import { useEffect, useRef, useState } from 'react'
import { profile } from './content'
import type { Copy, Locale } from './content'

type Stats = {
  repos: number
  stars: number
  forks: number
  release: string | null
  downloads: number | null
  time: number
}
const cacheKey = 'gm-github-v2'
const lifetime = 6 * 60 * 60 * 1000
let request: Promise<Stats> | undefined

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

function readCache(): Stats | undefined {
  try {
    const result = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    if (
      result &&
      count(result.repos) &&
      count(result.stars) &&
      count(result.forks) &&
      Number.isFinite(result.time) &&
      Date.now() >= result.time &&
      Date.now() - result.time < lifetime &&
      (result.release === null || typeof result.release === 'string')
      && (result.downloads === null || count(result.downloads))
    )
      return result
  } catch {
    /* Storage is optional. */
  }
}

async function api(path: string, allowMissing = false) {
  const response = await fetch(`https://api.github.com/${path}`, {
    signal: AbortSignal.timeout(9000),
    credentials: 'omit',
  })
  if (allowMissing && response.status === 404) return null
  if (!response.ok) throw new Error('GitHub unavailable')
  return response.json()
}

function loadStats() {
  const cached = readCache()
  if (cached) return Promise.resolve(cached)
  request ??= Promise.all([
    api(`users/${profile.handle}`),
    api(`repos/${profile.handle}/gonix`),
    api(`repos/${profile.handle}/gonix/releases/latest`, true).catch(
      () => null,
    ),
  ])
    .then(([user, project, release]) => {
      if (
        !count(user?.public_repos) ||
        !count(project?.stargazers_count) ||
        !count(project?.forks_count)
      )
        throw new Error('Invalid GitHub data')
      const stable = typeof release?.tag_name === 'string' && /^[\w.+-]{1,60}$/.test(release.tag_name) && release.draft === false && release.prerelease === false
      const assets: { name?: string; state?: string; download_count?: unknown }[] = stable && Array.isArray(release.assets) ? release.assets : []
      const matches = assets.filter((asset) => asset?.name === 'gonix.zip' && asset.state === 'uploaded')
      const downloads = matches.length === 1 && count(matches[0].download_count) ? matches[0].download_count : null
      const stats: Stats = {
        repos: user.public_repos,
        stars: project.stargazers_count,
        forks: project.forks_count,
        release: stable ? release.tag_name : null,
        downloads,
        time: Date.now(),
      }
      try {
        localStorage.setItem(cacheKey, JSON.stringify(stats))
      } catch {
        /* Storage is optional. */
      }
      return stats
    })
    .finally(() => {
      request = undefined
    })
  return request
}

export function GitHubStats({ copy, locale, projectOnly = false }: { copy: Copy; locale: Locale; projectOnly?: boolean }) {
  const element = useRef<HTMLDivElement>(null)
  const [data, setData] = useState<Stats | null>()
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    let current = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        observer.disconnect()
        setLoading(true)
        void loadStats().then(
          (stats) => {
            if (current) setData(stats)
          },
          () => {
            if (current) setData(null)
          },
        )
      },
      { rootMargin: '320px' },
    )
    const reveal = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      entry.target.setAttribute('data-stats-visible', '')
      reveal.disconnect()
    }, { threshold: .17 })
    if (element.current) {
      observer.observe(element.current)
      reveal.observe(element.current)
    }
    return () => {
      current = false
      observer.disconnect()
      reveal.disconnect()
    }
  }, [])
  const formatter = new Intl.NumberFormat(locale)
  return (
    <div ref={element} className="github-stats">
      {data ? (
        <>
          <dl>
            {!projectOnly && <div>
              <dt>{copy.repos}</dt>
              <dd><span>{formatter.format(data.repos)}</span></dd>
            </div>}
            <div>
              <dt>{copy.stars}</dt>
              <dd><span>{formatter.format(data.stars)}</span></dd>
            </div>
            <div>
              <dt>{copy.forks}</dt>
              <dd><span>{formatter.format(data.forks)}</span></dd>
            </div>
            {data.release && (
              <div>
                <dt>{copy.release}</dt>
                <dd className="release"><span>{data.release}</span></dd>
              </div>
            )}
            {data.downloads !== null && (
              <div>
                <dt>{copy.downloads}</dt>
                <dd><span>{formatter.format(data.downloads)}</span></dd>
              </div>
            )}
          </dl>
          {data.downloads !== null && <small className="metric-note">{copy.downloadsScope}</small>}
          <small>
            {copy.updated}{' '}
            <time dateTime={new Date(data.time).toISOString()}>
              {new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).format(
                data.time,
              )}
            </time>
          </small>
        </>
      ) : (
        <p role="status">
          {loading ? (data === null ? copy.statsError : copy.statsLoading) : ''}
        </p>
      )}
    </div>
  )
}

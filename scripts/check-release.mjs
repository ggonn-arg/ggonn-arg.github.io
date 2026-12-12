import assert from 'node:assert/strict'
import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const origin = new URL(process.argv[2] ?? 'http://127.0.0.1:4173')
const outputFile = process.argv[3] ?? 'artifacts/final/static-audit.json'
const production = 'https://ggonn-arg.github.io'
const linkedIn = 'https://www.linkedin.com/in/gonzalo-morales-29500816a/'
const paths = ['/', '/es/', '/projects/gonix/', '/es/projects/gonix/']
const pages = new Map()
const output = { status: {}, metadata: {}, internalLinks: 0, images: {}, distribution: {} }

for (const path of paths) {
  const response = await fetch(new URL(path, origin))
  assert.equal(response.status, 200, path)
  const html = await response.text()
  const language = path.startsWith('/es/') ? 'es' : 'en'
  const defaultPath = language === 'es' ? path.slice(3) || '/' : path
  assert(html.includes(`<html lang="${language}">`), path)
  assert.equal([...html.matchAll(/<h1(?=[\s>])/g)].length, 1, path)
  assert.match(html, /<title>[^<]+<\/title>/)
  assert.match(html, /<meta name="description" content="[^"]+">/)
  assert(html.includes(`<link rel="canonical" href="${production}${path}">`), path)
  for (const [tag, alternate] of [['en', defaultPath], ['es', '/es' + defaultPath], ['x-default', defaultPath]]) {
    assert(html.includes(`hreflang="${tag}" href="${production}${alternate}"`), `${path} ${tag}`)
  }
  const image = defaultPath === '/' ? '/media/social.png' : '/media/gonix-social.png'
  assert(html.includes(`property="og:image" content="${production}${image}"`), path)
  assert(html.includes(`name="twitter:image" content="${production}${image}"`), path)
  assert(html.includes('name="twitter:card" content="summary_large_image"'), path)
  assert.match(html, /<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self';/)
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])
  assert(schema['@graph'].find((item) => item['@type'] === 'Person').sameAs.includes(linkedIn), path)
  assert(html.includes('id="main"'), path)
  const privacyAnchor = language === 'es' ? 'spanish' : 'english'
  const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/i)?.[0]
  assert(footer?.includes(`href="/privacy.html#${privacyAnchor}"`), `${path} footer privacy link`)
  assert([...html.matchAll(/<img\b[^>]*>/g)].every(([tag]) => /\balt="[^"]*"/.test(tag)), path)
  assert(!/<iframe\b|href="(?:javascript|file):/i.test(html), path)
  pages.set(path, html)
  output.status[path] = response.status
  output.metadata[path] = { language, canonical: production + path, image }
}

const response = await fetch(new URL('/missing-release-test/', origin))
assert.equal(response.status, 404)
const missing = await response.text()
assert(missing.includes('Page not found') && missing.includes('Página no encontrada') && missing.includes('content="noindex"'))
output.status['/missing-release-test/'] = response.status
pages.set('/404.html', missing)
const sitemap = await fetch(new URL('/sitemap.xml', origin)).then((result) => result.text())
assert.deepEqual([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, link]) => link).sort(), paths.map((path) => production + path).sort())
const robots = await fetch(new URL('/robots.txt', origin)).then((result) => result.text())
assert(robots.includes(`Sitemap: ${production}/sitemap.xml`))

const privacyResponse = await fetch(new URL('/privacy.html', origin))
assert.equal(privacyResponse.status, 200)
const privacy = await privacyResponse.text()
assert(privacy.includes('Privacy on the portfolio') && privacy.includes('Privacidad en el portfolio'))
const adsResponse = await fetch(new URL('/ads.txt', origin))
assert.equal(adsResponse.status, 200)
assert.match(adsResponse.headers.get('content-type') ?? '', /^text\/plain(?:\s*;|$)/i)
assert.deepEqual(Buffer.from(await adsResponse.arrayBuffer()), await readFile('ads.txt'))
output.status['/privacy.html'] = privacyResponse.status
output.status['/ads.txt'] = adsResponse.status

const assets = new Set()
for (const [path, html] of pages) {
  for (const [, reference] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    if (!reference.startsWith('/') && !reference.startsWith('#')) continue
    const target = new URL(reference.replaceAll('&amp;', '&'), new URL(path, origin))
    if (target.origin !== origin.origin) continue
    if (target.hash) {
      const destination = target.pathname === '/privacy.html' ? privacy : pages.get(target.pathname)
      assert(destination?.includes(`id="${target.hash.slice(1)}"`), `${path} → ${reference}`)
    }
    assets.add(target.pathname)
  }
}
await Promise.all([...assets].map(async (path) => {
  const asset = await fetch(new URL(path, origin), { method: 'HEAD' })
  assert.equal(asset.status, 200, path)
}))
output.internalLinks = assets.size

for (const [file, width, height] of [
  ['media/social.png', 1200, 630], ['media/gonix-social.png', 1200, 630],
  ['favicon-32.png', 32, 32], ['apple-touch-icon.png', 180, 180],
]) {
  const png = await readFile(join('dist', file))
  assert.equal(png.toString('ascii', 1, 4), 'PNG', file)
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [width, height], file)
  output.images[file] = { width, height, bytes: png.length }
}

const files = (await readdir('dist', { recursive: true, withFileTypes: true })).filter((entry) => entry.isFile())
const secret = /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{40,}|\bAIza[A-Za-z0-9_-]{35}\b/
const localPath = /(?:[A-Z]:[\\/]+(?:Users|Windows|Program Files)[\\/]|file:\/\/\/)/i
for (const entry of files) {
  const path = join(entry.parentPath, entry.name)
  assert(!/[\\/](?:artifacts|backups|resources|node_modules)[\\/]|\.(?:map|zip|env)$/i.test(path), path)
  if (!/\.(?:html|js|css|svg|xml|txt)$/i.test(entry.name)) continue
  const file = await readFile(path, 'utf8')
  assert(!secret.test(file) && !localPath.test(file), `Sensitive pattern in ${path}`)
}
output.distribution = {
  files: files.length,
  bytes: (await Promise.all(files.map(async (entry) => (await stat(join(entry.parentPath, entry.name))).size))).reduce((total, size) => total + size, 0),
}
await mkdir(dirname(outputFile), { recursive: true })
await writeFile(outputFile, JSON.stringify(output, null, 2) + '\n')
console.log(`Passed: static routes, 404, metadata, ${assets.size} internal destinations, image dimensions and distribution checks.`)

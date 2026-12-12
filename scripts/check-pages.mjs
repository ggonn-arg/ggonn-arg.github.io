import assert from 'node:assert/strict'
import { access, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

const root = await readdir('dist')
assert(!root.includes('gonix'), 'The independent Gonix site owns /gonix/.')

for (const file of ['ads.txt', 'privacy.html']) {
  const builtFile = await readFile(join('dist', file))
  const sourceFile = await readFile(file)
  assert(builtFile.equals(sourceFile), `dist/${file} must match the source file byte for byte.`)
}

const adsRecord = 'google.com, pub-8497484963386778, DIRECT, f08c47fec0942fa0'
const ads = await readFile('dist/ads.txt', 'latin1')
assert.equal(ads.replace(/\r?\n$/, ''), adsRecord)

const portfolioPages = ['index.html', 'es/index.html', 'projects/gonix/index.html', 'es/projects/gonix/index.html']
for (const path of portfolioPages) {
  const html = await readFile(join('dist', path), 'utf8')
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? ''
  const expectedTag = '<meta name="google-adsense-account" content="ca-pub-8497484963386778">'
  const tags = html.match(/<meta\b[^>]*\bname\s*=\s*["']google-adsense-account["'][^>]*>/gi) ?? []
  assert.deepEqual(tags, [expectedTag], path)
  assert(head.includes(expectedTag), `AdSense verification tag must be in <head> in ${path}`)
}

const blockedServices = /\b(?:adsbygoogle|googlesyndication\.com|doubleclick\.net|googletagmanager\.com|google-analytics\.com|fundingchoicesmessages\.google\.com)\b/i
for (const entry of await readdir('dist', { recursive: true, withFileTypes: true })) {
  const path = join(entry.parentPath, entry.name)
  assert(!/[\\/](?:artifacts|backups|resources|node_modules)(?:[\\/]|$)|PORTFOLIO_ADSENSE_READINESS\.md$/i.test(path), path)
  if (!entry.isFile() || !/\.(?:html|[cm]?js|css)$/i.test(entry.name)) continue
  const content = await readFile(path, 'utf8')
  assert(!blockedServices.test(content), `Advertising or tracking code in ${path}`)
  if (!entry.name.endsWith('.html')) continue
  for (const [, attributes] of content.matchAll(/<script\b([^>]*)>/gi)) {
    const src = attributes.match(/\bsrc\s*=\s*["']([^"']+)["']/i)?.[1]
    assert(src ? /^\/(?!\/)/.test(src) : /\btype\s*=\s*["']application\/ld\+json["']/i.test(attributes),
      `Only same-origin scripts and inert JSON-LD are allowed in ${path}`)
  }
}

for (const path of ['404.html', 'sitemap.xml', 'robots.txt', 'favicon.svg', '.nojekyll']) await access(join('dist', path))

console.log('Pages artifact verified: AdSense meta only, exact ads.txt and privacy.html, and no advertising or tracking code.')

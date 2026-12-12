import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { buildYear, notFound, renderedPages, siteUrl } from '../node_modules/.tmp/portfolio-ssr/entry-server.js'

const csp = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src 'self' https://api.github.com; base-uri 'none'; form-action 'none'; object-src 'none'"
const template = (await readFile('dist/index.html', 'utf8'))
  .replace(/<meta charset="UTF-8"\s*\/?\s*>/i, `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}">`)
if (!template.includes('Content-Security-Policy')) throw new Error('Missing CSP insertion point')
for (const page of renderedPages) {
  const directory = `dist${page.path}`
  await mkdir(directory, { recursive: true })
  const html = template
    .replace('<html lang="en">', `<html lang="${page.lang}">`)
    .replace('<title>Gonzalo Morales — Portfolio</title>', () => page.head)
    .replace('<div id="root"></div>', () => `<div id="root" data-year="${buildYear}">${page.body}</div>`)
  await writeFile(`${directory}index.html`, html)
}
const missing = template
  .replace(/<script[^>]*type="module"[^>]*><\/script>/g, '')
  .replace(/<link[^>]+rel="modulepreload"[^>]*>/g, '')
  .replace('<title>Gonzalo Morales — Portfolio</title>', '<title>404 — Page not found · Página no encontrada</title>\n    <meta name="robots" content="noindex">')
  .replace('<div id="root"></div>', () => notFound)
await writeFile('dist/404.html', missing)
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${renderedPages.map((page) => `  <url><loc>${page.url}</loc>${page.alternates.map((alt) => `<xhtml:link rel="alternate" hreflang="${alt.lang}" href="${alt.url}"/>`).join('')}</url>`).join('\n')}
</urlset>\n`)
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`)
await writeFile('dist/.nojekyll', '')
await Promise.all(['ads.txt', 'privacy.html'].map((file) => copyFile(file, `dist/${file}`)))

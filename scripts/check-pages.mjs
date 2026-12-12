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

for (const path of [
  'index.html', 'es/index.html', 'projects/gonix/index.html', 'es/projects/gonix/index.html',
  '404.html', 'sitemap.xml', 'robots.txt', 'favicon.svg', '.nojekyll',
]) await access(join('dist', path))

console.log('Pages artifact verified, including exact copies of ads.txt and privacy.html.')

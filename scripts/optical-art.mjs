import { readFile, writeFile } from 'node:fs/promises'

const official = await readFile('public/media/gonix-mark.svg', 'utf8')
const [tile, glyph] = [...official.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((match) => match[1])
if (!tile || !glyph) throw new Error('Official Gonix vector paths were not found.')

const definitions = `<defs>
  <path id="tile" d="${tile}"/>
  <linearGradient id="face" x1="0" y1="0" x2="1" y2="1" gradientUnits="objectBoundingBox">
    <stop stop-color="#ebf2ff"/><stop offset=".24" stop-color="#758aaf"/>
    <stop offset=".5" stop-color="#303d60"/><stop offset=".72" stop-color="#151f39"/>
    <stop offset=".91" stop-color="#6589de"/><stop offset="1" stop-color="#bccff4"/>
  </linearGradient>
  <linearGradient id="edge" x2=".3" y2="1">
    <stop stop-color="#d9e9ff"/><stop offset=".44" stop-color="#1b3b8d"/><stop offset=".75" stop-color="#0e1b39"/><stop offset="1" stop-color="#6a95ff"/>
  </linearGradient>
  <linearGradient id="key" x2="1" y2="1">
    <stop stop-color="#0c1328"/><stop offset=".66" stop-color="#070c18"/><stop offset="1" stop-color="#121e3b"/>
  </linearGradient>
  <radialGradient id="light"><stop stop-color="#476bcf" stop-opacity=".8"/><stop offset=".5" stop-color="#203988" stop-opacity=".54"/><stop offset="1" stop-color="#0b1127" stop-opacity="0"/></radialGradient>
  <filter id="shadow" x="-.5" y="-.5" width="2" height="2"><feGaussianBlur stdDeviation="2.6"/></filter>
</defs>`

function plate(transform) {
  return `<g transform="${transform}">
    <use href="#tile" fill="#02050e" transform="translate(3 7)" opacity=".85" filter="url(#shadow)"/>
    ${Array.from({ length: 12 }, (_, i) => {
      const layer = (12 - i) / 12
      return `<use href="#tile" transform="translate(${layer * 4} ${layer * 6})" fill="url(#edge)" stroke="#122a64" stroke-width=".19"/>`
    }).join('')}
    <use href="#tile" fill="url(#face)" stroke="#b8ceff" stroke-width=".28"/>
    <path d="${glyph}" fill="none" stroke="#92aee1" stroke-linecap="round" stroke-linejoin="round" stroke-width="5.35" transform="translate(.09 .24)"/>
    <path d="${glyph}" fill="none" stroke="url(#key)" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"/>
  </g>`
}

await writeFile('public/media/gonix-optical.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 720">
  ${definitions}
  <ellipse cx="360" cy="372" rx="344" ry="317" fill="url(#light)" opacity=".5"/>
  ${plate('translate(351 351) rotate(-16) skewX(-7) scale(7.85 6.8) translate(-32 -32)')}
</svg>`)

const stars = Array.from({ length: 930 }, (_, index) => {
  const position = (index * 1543) % 899
  const x = position % 31 * 1.96 + 2.1
  const y = Math.floor(position / 31) * 2.12 + 1.5
  return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${index % 11 === 0 ? '.49' : '.26'}" opacity="${.37 + index % 6 * .11}"/>`
}).join('')
await writeFile('public/media/gonix-intro.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-7 -7 78 78"><defs><clipPath id="shape"><path d="${tile}"/></clipPath><mask id="ink"><rect width="64" height="64" fill="white"/><path d="${glyph}" stroke="black" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></mask></defs><g clip-path="url(#shape)" mask="url(#ink)" fill="#a2c4ff">${stars}</g><path d="${tile}" fill="none" stroke="#7ba7ff" opacity=".28" stroke-width=".24"/></svg>`)

const schematic = `<g fill="none" stroke="#0b1b4d" stroke-width="2">
  <path d="M935 442h185v130H965zm39-46h185v130m-145-176h184v130" opacity=".6"/>
  <path d="M915 570h212l118-119m-212 0v216m76-274 118 206m-252-47 286 1" opacity=".36"/>
  <circle cx="1058" cy="494" r="136" stroke-dasharray="3 8" opacity=".64"/>
  <circle cx="1058" cy="494" r="196" stroke-dasharray="2 9" opacity=".44"/>
  <path d="M818 494h476m-236-244v489" opacity=".31"/>
</g><g fill="#1037be"><circle cx="1058" cy="494" r="6"/><circle cx="1120" cy="570" r="5"/><circle cx="1198" cy="350" r="5"/><circle cx="935" cy="442" r="5"/></g>`
await writeFile('public/media/gonix-editorial.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900">
  <defs><pattern id="dot" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".75" fill="#0d2159" opacity=".17"/></pattern></defs>
  <path fill="#dbe2f2" d="M0 0h1440v900H0z"/>
  <path fill="url(#dot)" d="M0 0h1440v900H0z"/>
  <path d="M0 30h1440M0 870h1440M42 0v900m1356-900v900M760 30v840" fill="none" stroke="#112457" stroke-width="2" opacity=".45"/>
  <path fill="#142e83" d="M43 31h716v838H43z"/>
  <path fill="#0b225f" d="M43 680 705 32h54v837H43z"/>
  <path fill="#3655bd" d="M43 676 699 32h44L43 728z"/>
  <path d="M83 175h659M83 734h659" fill="none" stroke="#c1ceff" stroke-opacity=".54"/>
  <text x="72" y="511" fill="#edf2ff" font-family="Impact, Arial Narrow, sans-serif" font-size="250" letter-spacing="-7">GONIX</text>
  <text x="88" y="559" fill="#aebff2" font-family="monospace" font-size="19" letter-spacing="5">WINDOWS / POWERSHELL</text>
  ${schematic}
  <path fill="#0b1b4d" d="M1190 738h103v3h-103zM1253 751h40v3h-40zM87 795h108v4H87z"/>
</svg>`)

const letters = {
  G: 'M14 5 11 2H5L1 6v9l4 4h6l3-3v-5H9',
  O: 'M5 2h6l4 4v9l-4 4H5l-4-4V6Z',
  N: 'M1 19V2h1l12 17V2',
  Z: 'M1 2h14v1L1 18v1h14',
  A: 'M1 19 7 2h2l6 17M4 13h8',
  L: 'M1 2v17h13',
  M: 'M1 19V2h1l6 9h2l6-9h1v17',
  R: 'M1 19V2h10l3 3v4l-3 3H1m7 0 7 7',
  E: 'M14 2H1v17h13M1 10h10',
  S: 'M14 4l-2-2H4L1 5v3l4 2 7 2 2 2v2l-3 3H4l-3-2',
}
function word(text, x, y) {
  return [...text].map((letter, index) => `<path transform="translate(${x + index * 19} ${y})" d="${letters[letter]}"/>`).join('')
}
const makeSignature = (view, body, ink, accent) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}"><g fill="none" stroke="${ink}" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="bevel">${body}</g><path d="${accent}" fill="#8fafff"/></svg>`
const full = word('GONZALO', 2, 3) + word('MORALES', 146, 3)
await writeFile('public/media/signature.svg', makeSignature('0 0 278 28', full, '#f3f2ef', 'M135 7h5l-5 14h-5z'))
await writeFile('public/media/signature-mono.svg', makeSignature('0 0 278 28', full, '#121721', 'M135 7h5l-5 14h-5z'))
await writeFile('public/media/signature-compact.svg', makeSignature('0 0 142 57', word('GONZALO', 3, 3) + word('MORALES', 11, 28), '#f3f2ef', 'M1 34h5L1 48z'))
await writeFile('public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#10152e"/><g transform="translate(12 15) scale(1.17)" fill="none" stroke="#f2f2ef" stroke-width="2.2" stroke-linecap="square" stroke-linejoin="bevel">${word('GM', 0, 0)}</g><path d="M13 46h12l-3 5H10z" fill="#a3b9ff"/></svg>`)
await writeFile('public/media/social.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
  ${definitions}
  <rect width="1200" height="630" fill="#090a10"/>
  <ellipse cx="910" cy="318" rx="490" ry="440" fill="url(#light)"/>
  <g fill="#f2f2ef" font-family="Impact, Arial Narrow, sans-serif" font-size="151" letter-spacing="-2">
    <text x="58" y="275">GONZALO</text>
    <text x="58" y="424">MORALES<tspan fill="#a3b9ff">.</tspan></text>
  </g>
  ${plate('translate(922 306) rotate(-16) skewX(-8) scale(6.45 5.7) translate(-32 -32)')}
  <path d="M65 532h1069" stroke="#b4c3ff" stroke-opacity=".32"/>
</svg>`)

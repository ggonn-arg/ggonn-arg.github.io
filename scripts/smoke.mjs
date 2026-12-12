import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const executable = process.argv[2]
assert(executable, 'Pass the path to a Chromium or Chrome executable.')
const root = resolve('dist')
const profile = await mkdtemp(join(tmpdir(), 'portfolio-chrome-'))
const errors = []
const exceptions = new Map()
const badResources = []
const unexpectedRequests = new Set()
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.xml': 'application/xml' }
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://127.0.0.1').pathname
    const file = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`)
    if (!file.startsWith(root + sep)) throw new Error('Invalid path')
    const bytes = await readFile(file)
    res.writeHead(200, { 'content-type': mime[extname(file)] ?? 'application/octet-stream' })
    res.end(bytes)
  } catch {
    const path = new URL(req.url, 'http://127.0.0.1').pathname
    const body = !extname(path) ? await readFile(join(root, '404.html')).catch(() => undefined) : undefined
    res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' }).end(body)
  }
})
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = `http://127.0.0.1:${server.address().port}`
const browser = spawn(executable, [
  '--headless', '--no-first-run', '--no-default-browser-check', '--mute-audio',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--use-gl=angle',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', 'about:blank',
], { windowsHide: true, stdio: 'ignore' })
let socket
const pending = new Map()
let id = 0
let recording
const videos = []
const ffmpeg = process.env.PORTFOLIO_FFMPEG
function send(method, params = {}) {
  return new Promise((done, fail) => {
    const key = ++id
    const timeout = setTimeout(() => { pending.delete(key); fail(new Error(`Timed out: ${method}`)) }, 12000)
    pending.set(key, (message) => { clearTimeout(timeout); if (message.error) fail(new Error(message.error.message)); else done(message.result) })
    socket.send(JSON.stringify({ id: key, method, params }))
  })
}
async function evaluate(expression, gesture = false) {
  const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: gesture })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}
async function eventually(expression, label) {
  for (let i = 0; i < 50; i++) {
    if (await evaluate(`Boolean(${expression})`)) return
    await delay(90)
  }
  throw new Error(`Missing: ${label}`)
}
async function go(path) {
  await send('Page.navigate', { url: origin + path })
  await eventually(`document.readyState === 'complete' && location.pathname === ${JSON.stringify(path)}`, path)
}
async function metrics(width, height, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile, screenOrientation: { type: 'portraitPrimary', angle: 0 } })
  await send('Emulation.setTouchEmulationEnabled', { enabled: mobile })
}
async function key(key, code, windowsVirtualKeyCode) {
  const text = key === 'Enter' ? '\r' : key === ' ' ? ' ' : undefined
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode, text })
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode })
}
async function screenshot(file) {
  const png = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false, optimizeForSpeed: true })
  await writeFile(file, Buffer.from(png.data, 'base64'))
}

async function startRecording(name) {
  if (!ffmpeg) return
  recording = { name, frames: [], start: performance.now() }
  await send('Page.startScreencast', { format: 'jpeg', quality: 77, maxWidth: 960, maxHeight: 700, everyNthFrame: 1 })
}

async function stopRecording() {
  if (!recording) return
  await send('Page.stopScreencast')
  videos.push({ ...recording, end: performance.now() })
  recording = undefined
}

async function exportRecordings(directory) {
  for (const { name, frames, start, end } of videos) {
    assert(frames.length >= 2, `Missing video frames for ${name}`)
    const encoder = spawn(ffmpeg, [
      '-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '20', '-c:v', 'mjpeg',
      '-i', 'pipe:0', '-an', '-c:v', 'libvpx-vp9', '-deadline', 'realtime', '-cpu-used', '7',
      '-crf', '34', '-b:v', '0', `${directory}/${name}.webm`,
    ], { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] })
    const completed = once(encoder, 'exit')
    let index = 0
    for (let time = start; time <= end; time += 50) {
      while (frames[index + 1]?.time <= time) index++
      if (!encoder.stdin.write(frames[index].data)) await once(encoder.stdin, 'drain')
    }
    encoder.stdin.end()
    const [code] = await completed
    assert.equal(code, 0, `FFmpeg failed for ${name}`)
  }
}

try {
  let port
  for (let i = 0; i < 80 && !port; i++) {
    await delay(100)
    port = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').then((data) => data.split(/\s/)[0], () => undefined)
  }
  assert(port, 'Chromium did not start.')
  const tabs = await fetch(`http://127.0.0.1:${port}/json/list`).then((response) => response.json())
  socket = new WebSocket(tabs[0].webSocketDebuggerUrl)
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail })
  let activeDocument = 'about:blank'
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const finish = pending.get(message.id)
      pending.delete(message.id)
      finish?.(message)
    }
    if (message.method === 'Page.frameNavigated' && !message.params.frame.parentId) activeDocument = message.params.frame.url
    if (message.method === 'Runtime.exceptionThrown') {
      const detail = message.params.exceptionDetails
      exceptions.set(detail.exceptionId, `${detail.url ?? activeDocument}: ${detail.exception?.description ?? detail.text}`)
    }
    if (message.method === 'Runtime.exceptionRevoked') exceptions.delete(message.params.exceptionId)
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(({ value, description }) => value ?? description).join(' '))
    if (message.method === 'Log.entryAdded' && message.params.entry.source === 'security' && message.params.entry.level === 'error') errors.push(message.params.entry.text)
    if (message.method === 'Network.requestWillBeSent') {
      const url = new URL(message.params.request.url)
      if (/^https?:$/.test(url.protocol) && url.origin !== origin && url.origin !== 'https://api.github.com') {
        unexpectedRequests.add(url.origin)
      }
    }
    if (message.method === 'Network.responseReceived') {
      const { response, type } = message.params
      const expected404 = type === 'Document' && response.url === `${origin}/missing-release-test/` && response.status === 404
      if (!expected404 && response.url.startsWith(origin) && response.status >= 400) badResources.push(response.url)
    }
    if (message.method === 'Page.screencastFrame') {
      recording?.frames.push({ data: Buffer.from(message.params.data, 'base64'), time: performance.now() })
      void send('Page.screencastFrameAck', { sessionId: message.params.sessionId }).catch(() => undefined)
    }
  }
  await send('Runtime.enable')
  await send('Page.enable')
  await send('Network.enable')
  await send('Log.enable')
  await send('Page.bringToFront')
  await send('Emulation.setFocusEmulationEnabled', { enabled: true })
  const regularMotion = { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] }
  await send('Emulation.setEmulatedMedia', regularMotion)

  if (process.argv.includes('--capture-gonix')) {
    const website = 'https://ggonn-arg.github.io/gonix/'
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await metrics(1440, 900)
    await send('Page.navigate', { url: website })
    await eventually("location.href === 'https://ggonn-arg.github.io/gonix/' && document.readyState === 'complete' && document.title.includes('Gonix')", 'official website')
    await evaluate('document.fonts.ready.then(() => true)')
    await mkdir('public/media/gonix', { recursive: true })
    await mkdir('artifacts/final', { recursive: true })
    const poster = await send('Page.captureScreenshot', { format: 'webp', quality: 88, captureBeyondViewport: false })
    await writeFile('public/media/gonix/website.webp', Buffer.from(poster.data, 'base64'))
    await screenshot('artifacts/final/gonix-official-source.png')
    await send('Page.navigate', { url: 'about:blank' })
    await eventually("location.href === 'about:blank'", 'image resizing context')
    const preview = await evaluate(`(async () => {
      const image = new Image();
      image.src = 'data:image/webp;base64,${poster.data}';
      await image.decode();
      const canvas = document.createElement('canvas');
      [canvas.width,canvas.height] = [720,450];
      canvas.getContext('2d').drawImage(image,0,0,720,450);
      return canvas.toDataURL('image/webp',.88).split(',')[1];
    })()`)
    await writeFile('public/media/gonix/website-720.webp', Buffer.from(preview, 'base64'))
    console.log('Captured the official site at 1440 × 900.')
  } else if (process.argv.includes('--social')) {
    await metrics(1200, 630)
    await go('/media/social.svg')
    await screenshot('public/media/social.png')
    await metrics(1200, 630)
    await go('/media/gonix/website.webp')
    await evaluate("document.documentElement.style.background='#070911'; document.body.style.cssText='margin:0;overflow:hidden;background:#070911'; document.querySelector('img').style.cssText='display:block;margin:0;width:100vw;height:100vh;object-fit:cover;object-position:center 38%'")
    await screenshot('public/media/gonix-social.png')
    for (const [size, output] of [[32, 'favicon-32.png'], [180, 'apple-touch-icon.png']]) {
      await metrics(size, size)
      await go('/favicon.svg')
      await screenshot(`public/${output}`)
    }
  } else if (process.argv.includes('--runtime')) {
    const results = { viewportChecks: [], frameCounts: {}, memory: {}, accessibility: {} }
    const reduced = { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }
    await send('Emulation.setEmulatedMedia', reduced)
    const noOverflow = 'document.documentElement.scrollWidth <= innerWidth'
    for (const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [390, 844], [320, 720]]) {
      await metrics(width, height, width < 800)
      for (const path of ['/projects/gonix/', '/es/projects/gonix/']) {
        await go(path)
        await eventually("document.documentElement.classList.contains('enhanced')", 'case hydration')
        await evaluate("document.querySelector('.motion-control summary').click()")
        assert(await evaluate(`${noOverflow} && (() => { const r = document.querySelector('.motion-panel').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth })()`), `${path} panel ${width}`)
        await evaluate("document.querySelector('.capture-open').click()")
        await eventually("document.querySelector('.capture-dialog').open", 'case lightbox')
        assert(await evaluate(`${noOverflow} && (() => { const r = document.querySelector('.capture-dialog').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight })()`), `${path} dialog ${width}`)
        const ax = await send('Accessibility.getFullAXTree')
        assert(ax.nodes.some((node) => node.role?.value === 'dialog' && node.name?.value && !node.ignored), 'Named dialog in Chromium accessibility tree')
        await key('Escape', 'Escape', 27)
        results.viewportChecks.push({ path, width, height })
      }
    }
    await metrics(1440, 900)
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `{
      window.sceneDraws = 0;
      window.chimes = 0;
      const originalContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...options) {
        const context = originalContext.call(this, type, ...options);
        if (type === 'webgl2' && context && this.matches('.optical-canvas') && context !== window.lastContext) {
          window.lastContext = context;
          for (const name of ['drawArrays', 'drawElements']) {
            const draw = context[name];
            context[name] = function (...args) { window.sceneDraws++; return draw.apply(this, args) };
          }
        }
        return context;
      };
      const originalOscillator = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function (...args) { window.chimes++; return originalOscillator.apply(this, args) };
    }` })
    await go('/')
    await eventually("document.documentElement.dataset.motion === 'reduced' && document.documentElement.classList.contains('enhanced')", 'automatic reduced home')
    const select = async (mode) => evaluate(`if (!document.querySelector('.motion-control').open) document.querySelector('.motion-control summary').click(); document.querySelector('input[value="${mode}"]').click()`)
    await evaluate("document.querySelector('#contact').scrollIntoView({behavior:'instant'})")
    await eventually("Number(document.querySelector('[role=progressbar]').getAttribute('aria-valuenow')) > 70 && document.querySelector('a[href=\"#contact\"][aria-current]')", 'real reading progress and active contact')
    const homeAX = await send('Accessibility.getFullAXTree')
    const links = homeAX.nodes.filter(({ ignored, role }) => !ignored && role?.value === 'link').map(({ name }) => name?.value)
    assert.equal(links.filter((name) => name === 'LinkedIn').length, 2)
    assert(!links.some((name) => name?.includes('LinkedIn LinkedIn')))
    assert(homeAX.nodes.some((node) => node.role?.value === 'progressbar' && node.name?.value === 'Reading progress'))
    results.accessibility = { links: ['LinkedIn (contact and footer)'], namedGalleryDialogs: results.viewportChecks.length, readingProgress: true }
    await evaluate("document.querySelector('.sound-control').click(); document.querySelector('.menu-control').click()", true)
    await eventually('window.chimes > 0', 'Web Audio created an audible oscillator when enabled')
    const chimes = await evaluate('window.chimes')
    await key('Escape', 'Escape', 27)
    await evaluate("document.querySelector('.sound-control').click(); document.querySelector('.menu-control').click()", true)
    await delay(200)
    assert.equal(await evaluate('window.chimes'), chimes, 'Sound off creates no oscillator')
    await key('Escape', 'Escape', 27)
    results.audioOscillators = chimes
    await evaluate("window.scrollTo({top:0,behavior:'instant'})")
    const takeMemory = async () => {
      await send('HeapProfiler.collectGarbage')
      const { usedSize } = await send('Runtime.getHeapUsage')
      return { jsHeapBytes: Math.round(usedSize), ...await send('Memory.getDOMCounters') }
    }
    await select('full')
    await eventually("window.sceneDraws > 0 && document.querySelector('.optical-mark[data-phase=metal]')", 'real WebGL drawing')
    const sampleDraws = async () => {
      const before = await evaluate('window.sceneDraws')
      await delay(430)
      return await evaluate('window.sceneDraws') - before
    }
    results.frameCounts.visibleDrawCalls = await sampleDraws()
    assert(results.frameCounts.visibleDrawCalls > 0)
    await evaluate("Object.defineProperty(document,'hidden',{configurable:true,value:true}); document.dispatchEvent(new Event('visibilitychange'))")
    results.frameCounts.hiddenDrawCalls = await sampleDraws()
    assert.equal(results.frameCounts.hiddenDrawCalls, 0)
    await evaluate("delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); window.scrollTo({top: document.body.scrollHeight, behavior:'instant'})")
    await eventually("document.querySelector('.optical-plane').getBoundingClientRect().bottom <= 0", 'WebGL plane outside the viewport')
    await delay(400)
    results.frameCounts.offscreenDrawCalls = await sampleDraws()
    assert.equal(results.frameCounts.offscreenDrawCalls, 0)
    await evaluate("document.querySelector('.motion-replay').click()")
    await eventually("scrollY < 2 && document.querySelector('.intro-enter') && document.querySelectorAll('.optical-canvas').length === 1", 'replay from below the fold')
    await key('Escape', 'Escape', 27)
    await select('reduced')
    await eventually("window.lastContext?.isContextLost() && !document.querySelector('.optical-canvas')", 'detached context is released')
    await evaluate('delete window.lastContext')
    results.memory.reducedAfterFirstScene = await takeMemory()
    for (let cycle = 0; cycle < 2; cycle++) {
      await select('full')
      await eventually("document.querySelector('.optical-mark[data-rendered]') && document.querySelectorAll('.optical-canvas').length === 1", 'one new scene after mode change')
      assert(!await evaluate("document.querySelector('.intro') !== null"), 'The same replay request starts the intro once')
      await select('reduced')
      await eventually("window.lastContext?.isContextLost() && !document.querySelector('.optical-canvas')", 'release on repeated mode change')
      await evaluate('delete window.lastContext')
    }
    results.memory.reducedAfterRepeatedScenes = await takeMemory()
    await go('/es/projects/gonix/')
    await select('full')
    await evaluate("document.querySelector('a.motion-replay').click()")
    await eventually("location.pathname === '/es/' && document.querySelector('.intro-enter') && !location.search", 'replay from the Spanish case returns to the Spanish home')
    assert.deepEqual([...errors, ...exceptions.values()], [])
    assert.deepEqual(badResources, [])
    assert.deepEqual([...unexpectedRequests], [], 'Unexpected third-party requests')
    await mkdir('artifacts/final', { recursive: true })
    await writeFile('artifacts/final/chromium-runtime.json', JSON.stringify(results, null, 2) + '\n')
    console.log('Passed: case viewport matrix, accessible names, audio, reading progress, hidden and offscreen rendering, WebGL release and repeated replay.')
  } else {
    const captures = process.argv.includes('--screenshots')
    const directory = 'artifacts/final'
    if (captures || ffmpeg) await mkdir(directory, { recursive: true })
    const capture = async (name) => { if (captures) await screenshot(`${directory}/${name}.png`) }
    const hasPhase = (phase) => `document.querySelector('.optical-mark')?.dataset.phase === '${phase}'`
    await send('Page.addScriptToEvaluateOnNewDocument', { source: `window.addEventListener('pagereveal', (event) => {
      document.documentElement.dataset.transitionState = event.viewTransition ? 'pending' : 'unavailable';
      event.viewTransition?.ready.then(() => { document.documentElement.dataset.sharedTransition = 'true' }).catch((error) => {
        document.documentElement.dataset.transitionState = error.message;
      });
    });
    new MutationObserver(() => {
      if (document.querySelector('.intro-exit')) document.documentElement.dataset.observedCurtain = 'true';
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['class'], childList: true });` })
    await metrics(1440, 900)
    await startRecording('01-opening')
    await send('Page.navigate', { url: origin + '/' })
    await eventually("document.querySelector('.intro-enter .opening-symbol') && document.querySelector('.opening-signature img').alt === 'Gonzalo Morales'", 'opening mark and signature')
    await delay(480)
    await capture('intro-assembly')
    await eventually("document.documentElement.dataset.observedCurtain === 'true'", 'curtain handoff')
    await capture('intro-handoff')
    await eventually(hasPhase('metal'), 'opening finishes rebuilding')
    await stopRecording()
    for (const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [768, 1024], [390, 844], [320, 720]]) {
      await metrics(width, height, width < 800)
      await go('/')
      await eventually("document.documentElement.classList.contains('enhanced') && !document.querySelector('.intro')", 'ready home')
      await eventually("document.fonts.check('600 24px Space Grotesk')", 'local font')
      assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), `Overflow at ${width}`)
      assert(await evaluate(`[...document.querySelectorAll('.hero-name > span')].every((line) => {const box=line.getBoundingClientRect(); return box.top > 72 && box.bottom < innerHeight - 31;})`), `Cropped hero name at ${width}`)
      if (width === 1440) {
        try { await eventually("document.querySelector('.optical-mark[data-rendered]')", 'extruded Gonix mark') }
        catch (error) {
          console.error(await evaluate(`({ canvas: !!document.querySelector('.optical-canvas'), context: !!document.createElement('canvas').getContext('webgl2'), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, visible: !document.hidden, loads: performance.getEntriesByType('resource').map(x => x.name).filter(x => x.includes('MarkCanvas')) })`), errors)
          throw error
        }
      }
      if (captures) {
        await eventually(hasPhase('metal'), 'settled mark')
        await capture(`home-${width}`)
      }
      await go('/es/')
      await eventually("document.documentElement.lang === 'es' && document.documentElement.classList.contains('enhanced')", 'Spanish page')
      assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), `Spanish overflow at ${width}`)
      assert(await evaluate("document.querySelector('.header-controls').getBoundingClientRect().right <= innerWidth"), `Spanish header overflow at ${width}`)
      if (captures) {
        await eventually(hasPhase('metal'), 'Spanish mark')
        await capture(`home-es-${width}`)
      }
    }
    await metrics(1440, 900)
    await go('/')
    await eventually("document.querySelector('.menu-control').getClientRects().length", 'interactive navigation')
    await eventually("document.querySelector('.optical-mark[data-rendered]')", 'desktop Gonix canvas')
    const emblem = await evaluate("document.querySelector('.optical-canvas').getBoundingClientRect().toJSON()")
    const startX = Math.round(emblem.x + emblem.width * .55)
    const startY = Math.round(emblem.y + emblem.height * .43)
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', buttons: 1, clickCount: 1, x: startX, y: startY })
    await eventually("document.querySelector('.optical-mark.is-dragging')", 'direct drag capture')
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', button: 'left', buttons: 1, x: startX + 41, y: startY + 18 })
    await delay(320)
    await capture('mark-drag')
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', buttons: 0, clickCount: 1, x: startX + 41, y: startY + 18 })
    await eventually("!document.querySelector('.optical-mark.is-dragging')", 'drag release')
    await eventually(hasPhase('metal'), 'rest position')
    await startRecording('02-logo-dissolve')
    await evaluate(`{
      const mark = document.querySelector('.optical-mark');
      const phases = [];
      const observer = new MutationObserver(() => {
        phases.push(mark.dataset.phase);
        if (mark.dataset.phase === 'metal') observer.disconnect();
      });
      window.manualPhases = phases;
      observer.observe(mark, { attributes: true, attributeFilter: ['data-phase'] });
      document.querySelector('.optical-control').click();
    }`)
    await eventually("window.manualPhases.includes('metal')", 'manually restored metal')
    assert.deepEqual(await evaluate('window.manualPhases'), ['dissolving', 'particles', 'rebuilding', 'metal'])
    await capture('mark-restored')
    await stopRecording()
    await startRecording('03-scroll')
    await evaluate("window.scrollTo({ top: innerHeight * .31, behavior: 'smooth' })")
    await eventually(hasPhase('dissolving'), 'scroll dissolve')
    await delay(320)
    await capture('scroll-dissolve')
    await evaluate("window.scrollTo({ top: innerHeight * .60, behavior: 'smooth' })")
    await eventually(hasPhase('particles'), 'scroll reaches particles')
    await capture('scroll-particles')
    await evaluate("window.scrollTo({ top: 0, behavior: 'smooth' })")
    await eventually(hasPhase('metal'), 'reverse scroll restores metal')
    await capture('scroll-restored')
    await evaluate("document.querySelector('#projects').scrollIntoView({ behavior: 'smooth' })")
    await delay(800)
    if (ffmpeg) {
      for (const section of ['about', 'skills', 'github', 'contact']) {
        await evaluate(`document.getElementById('${section}').scrollIntoView({ block: 'start', behavior: 'smooth' })`)
        await delay(890)
      }
    }
    await stopRecording()
    await startRecording('04-menu')
    await evaluate("document.querySelector('.menu-control').focus()")
    await key(' ', 'Space', 32)
    await eventually("document.querySelector('dialog').open && document.querySelector('dialog').contains(document.activeElement)", 'keyboard menu and dialog focus')
    await delay(795)
    await capture('menu')
    await key('Escape', 'Escape', 27)
    await eventually("!document.querySelector('dialog').open && document.activeElement.classList.contains('menu-control')", 'Escape and focus return')
    await delay(580)
    await stopRecording()
    await evaluate("document.querySelector('.menu-control').click()")
    await evaluate("document.querySelector('.menu-links a[href=\"#projects\"]').click()")
    await eventually("!document.querySelector('dialog').open && location.hash === '#projects' && document.activeElement.id === 'projects'", 'menu section and focus')
    await evaluate("document.querySelector('.project-row').scrollIntoView({ block: 'center', behavior: 'instant' })")
    await delay(300)
    const row = await evaluate("document.querySelector('.project-row h3 a').getBoundingClientRect().toJSON()")
    assert(row.y > 72 && row.y + 12 < 900, JSON.stringify(row))
    await startRecording('05-hover')
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: row.x + 16, y: row.y + 12 })
    try { await eventually("document.querySelector('.floating-preview').classList.contains('visible')", 'mouse preview') }
    catch (error) {
      console.error(await evaluate(`({ pointer: matchMedia('(pointer: fine)').matches, hover: matchMedia('(hover: hover)').matches, element: document.elementFromPoint(${row.x + 16},${row.y + 12})?.outerHTML.slice(0, 220), bounds: document.querySelector('.project-row h3 a').getBoundingClientRect().toJSON() })`), errors)
      throw error
    }
    await delay(480)
    await capture('hover-project')
    assert(await evaluate("document.querySelector('.floating-preview img').currentSrc.includes('/media/gonix/website')"), 'Preview must show the official capture')
    const previewX = await evaluate("document.querySelector('.floating-preview').getBoundingClientRect().x")
    for (let i = 1; i <= 16; i++) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: row.x + 16 + i * 13, y: row.y + 12 + i })
      await delay(27)
    }
    await delay(420)
    assert(await evaluate(`Math.abs(document.querySelector('.floating-preview').getBoundingClientRect().x - ${previewX}) > 25`))
    await capture('hover-follow')
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 8, y: 110 })
    await eventually("!document.querySelector('.floating-preview').classList.contains('visible')", 'preview exit')
    await delay(450)
    await stopRecording()
    await evaluate("document.querySelector('.accessible-preview summary').focus()")
    await key('Enter', 'Enter', 13)
    assert(await evaluate("document.querySelector('.accessible-preview').open"))
    await evaluate("document.querySelector('.accessible-preview summary').click()")
    if (captures) {
      for (const section of ['projects', 'about', 'skills', 'github', 'contact']) {
        await evaluate(`document.getElementById('${section}').scrollIntoView({ block: 'start', behavior: 'instant' })`)
        await delay(section === 'github' || section === 'about' ? 1200 : 760)
        await capture(section)
      }
    }
    await evaluate("document.querySelector('.sound-control').click()", true)
    assert.equal(await evaluate("document.querySelector('.sound-control').getAttribute('aria-pressed')"), 'true')
    await go('/es/')
    await eventually("document.querySelector('.sound-control').getAttribute('aria-pressed') === 'true'", 'persisted sound')
    await evaluate("document.querySelector('.sound-control').click()", true)
    assert.equal(await evaluate("localStorage.getItem('gm-sound')"), 'off')
    assert.equal(await evaluate('document.documentElement.lang'), 'es')
    await eventually(hasPhase('metal'), 'Spanish 3D scene restored')
    await capture('home-es-1440')
    await evaluate("location.hash = 'contact'")
    await evaluate("document.querySelector('.languages a[lang=en]').click()")
    await eventually("location.pathname === '/' && location.hash === '#contact' && document.documentElement.lang === 'en' && document.documentElement.classList.contains('enhanced')", 'localized section')
    await send('Browser.grantPermissions', { origin, permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] })
    await evaluate("document.querySelector('.contact-links button').click()", true)
    await eventually("document.querySelector('.copy-status').textContent === 'Email copied'", 'clipboard feedback')
    assert.equal(await evaluate('navigator.clipboard.readText()', true), 'gonzaamorales36@gmail.com')
    await evaluate("document.querySelector('.featured-image').scrollIntoView({block:'center',behavior:'instant'}); document.querySelector('.featured-image').focus({preventScroll:true})")
    await eventually("getComputedStyle(document.querySelector('.featured-image > .project-art')).viewTransitionName === 'gonix-cover'", 'outgoing shared cover')
    await evaluate("document.querySelector('.featured-image img').decode().then(() => true)")
    await eventually("!CSS.supports('selector(:active-view-transition)') || !document.documentElement.matches(':active-view-transition')", 'previous navigation animation has ended')
    await startRecording('06-case-transition')
    await delay(250)
    await key('Enter', 'Enter', 13)
    await eventually("location.pathname === '/projects/gonix/'", 'case navigation from feature')
    try { await eventually(`document.documentElement.dataset.sharedTransition === 'true' || (() => {
      const cover = document.querySelector('.case-art > .project-art');
      return cover && getComputedStyle(cover).animationName === 'case-arrival';
    })()`, 'native or CSS case transition') }
    catch (error) {
      console.error(await evaluate(`({ transition: document.documentElement.dataset.transitionState, motion: document.documentElement.dataset.motion, visibility: document.visibilityState })`))
      throw error
    }
    await eventually("document.querySelector('.chapter-motion .chapter-track')", 'horizontal case study')
    await delay(770)
    await capture('gonix-1440')
    await stopRecording()
    await evaluate(`const rail = document.querySelector('.chapter-window');
const second = rail.querySelectorAll('.chapter')[1];
rail.scrollIntoView({ block: 'center', behavior: 'instant' });
window.scrollBy(0, second.offsetLeft - (rail.clientWidth - second.offsetWidth) / 2)`)
    await delay(850)
    await capture('gonix-chapters')
    await evaluate("document.querySelector('.capture-gallery').scrollIntoView({block:'start'})")
    await delay(360)
    await capture('gallery')
    await startRecording('08-gallery')
    await evaluate("document.querySelector('.capture-thumbnails li:nth-child(2) a').click(); document.querySelector('.capture-open').focus({preventScroll:true})")
    await key('Enter', 'Enter', 13)
    await eventually("document.querySelector('.capture-dialog').open && document.querySelector('.capture-dialog img').getAttribute('src').endsWith('menu.webp')", 'actual CLI in lightbox')
    await evaluate("document.querySelector('.capture-toolbar button[aria-pressed]').click()")
    await eventually("document.querySelector('.capture-viewport').dataset.zoom === 'true'", 'image zoom')
    await delay(250)
    await capture('lightbox-zoom')
    await key('ArrowRight', 'ArrowRight', 39)
    await eventually("document.querySelector('.capture-viewport').dataset.zoom === 'false' && document.querySelector('.capture-dialog img').getAttribute('src').endsWith('perfiles.webp')", 'keyboard gallery navigation')
    await capture('lightbox')
    await key('Escape', 'Escape', 27)
    await eventually("!document.querySelector('.capture-dialog').open && document.activeElement.matches('.capture-open')", 'gallery focus returned')
    await delay(420)
    await stopRecording()
    await go('/es/projects/gonix/')
    assert.equal(await evaluate("document.querySelector('[rel=canonical]').getAttribute('href')"), 'https://ggonn-arg.github.io/es/projects/gonix/')
    assert.equal(await evaluate("document.querySelectorAll('link[rel=alternate][hreflang]').length"), 3)
    await delay(600)
    await capture('gonix-es-1440')
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await eventually("!document.querySelector('.chapter-motion')", 'reduced motion chapter layout')
    await go('/')
    await delay(250)
    assert(await evaluate("!document.querySelector('.intro,.optical-canvas') && document.querySelector('.optical-fallback').complete"))
    await startRecording('09-motion-preferences')
    const selectMode = async (mode) => {
      await evaluate(`if (!document.querySelector('.motion-control').open) document.querySelector('.motion-control summary').click(); document.querySelector('.motion-control input[value="${mode}"]').click()`)
    }
    await selectMode('full')
    await eventually("matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.motion === 'full' && document.querySelector('.optical-mark[data-rendered]')", 'Full Experience overrides the reduced system')
    await eventually(hasPhase('metal'), 'Full Experience metal')
    await delay(380)
    await capture('motion-full-over-system-reduced')
    await evaluate("document.querySelector('.motion-replay').click()")
    await eventually("document.querySelector('.intro-enter .opening-symbol') && document.querySelectorAll('.optical-canvas').length === 1", 'intro replays with one canvas')
    await delay(490)
    await capture('replay-intro')
    await key('Escape', 'Escape', 27)
    await eventually("!document.querySelector('.intro') && document.querySelectorAll('.optical-canvas').length === 1", 'replay can be skipped')
    await send('Page.reload')
    await eventually("document.documentElement.dataset.motion === 'full' && document.querySelector('.intro-enter')", 'full persisted through reload')
    await key('Escape', 'Escape', 27)
    await eventually(hasPhase('metal'), 'full still renders after reload')
    await evaluate("document.querySelector('.optical-control').click()")
    await eventually(hasPhase('dissolving'), 'forced-full actual shader')
    await send('Emulation.setEmulatedMedia', regularMotion)
    await selectMode('reduced')
    await eventually("document.documentElement.dataset.motion === 'reduced' && !document.querySelector('.intro,.optical-canvas')", 'reduced overrides the animated system')
    await capture('motion-reduced')
    await send('Page.reload')
    await eventually("document.documentElement.dataset.motion === 'reduced' && document.documentElement.classList.contains('enhanced')", 'reduced persisted')
    await selectMode('automatic')
    await eventually("document.documentElement.dataset.motion === 'full'", 'automatic follows enabled system')
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await eventually("document.documentElement.dataset.motion === 'reduced' && !document.querySelector('.optical-canvas')", 'automatic follows live system changes')
    await evaluate("document.querySelector('.motion-control summary').focus()")
    await key('Escape', 'Escape', 27)
    await delay(350)
    await stopRecording()
    await send('Emulation.setEmulatedMedia', regularMotion)
    const noWebGL = await send('Page.addScriptToEvaluateOnNewDocument', { source: `const nativeContext = HTMLCanvasElement.prototype.getContext;
HTMLCanvasElement.prototype.getContext = function (type, ...rest) { return type === 'webgl2' ? null : nativeContext.call(this, type, ...rest) }` })
    await go('/')
    await eventually("document.querySelector('.optical-canvas')", 'attempted 3D mount')
    assert(await evaluate("!document.querySelector('.optical-mark[data-rendered]') && document.querySelector('.optical-fallback').naturalWidth > 0"))
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: noWebGL.identifier })
    await send('Page.reload')
    await eventually("document.querySelector('.intro-enter .opening-symbol')", 'opening on full reload')
    await evaluate("document.querySelector('.intro-skip').click()")
    await eventually("!document.querySelector('.intro')", 'skip intro')
    await evaluate("localStorage.setItem('gm-github-v2', JSON.stringify({ repos: 9, stars: 0, forks: 3, release: 'v0.0.1', downloads: 7, time: Date.now() }))")
    await metrics(390, 844, true)
    await go('/')
    await eventually("document.documentElement.classList.contains('enhanced')", 'mobile hydration')
    await eventually(hasPhase('metal'), 'mobile hero ready')
    await startRecording('07-mobile')
    if (captures) {
      await evaluate("document.querySelector('.menu-control').click()")
      await delay(825)
      await capture('menu-mobile')
      await key('Escape', 'Escape', 27)
      await eventually("!document.querySelector('dialog').open", 'mobile menu close')
    }
    await evaluate("document.querySelector('.accessible-preview summary').scrollIntoView({ block: 'center' })")
    const summary = await evaluate("document.querySelector('.accessible-preview summary').getBoundingClientRect().toJSON()")
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: summary.x + 12, y: summary.y + 12 }] })
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await eventually("document.querySelector('.accessible-preview').open && !document.querySelector('.floating-preview').classList.contains('visible')", 'touch preview')
    await delay(310)
    await capture('mobile-project-preview')
    await stopRecording()
    await evaluate("document.querySelector('#github').scrollIntoView({ block: 'center' })")
    await eventually("document.querySelector('.github-stats dd')?.textContent === '9'", 'cached GitHub data')
    assert.equal(await evaluate("document.querySelectorAll('.github-stats dd')[1].textContent"), '0')
    await evaluate("localStorage.removeItem('gm-github-v2')")
    const apiFailure = await send('Page.addScriptToEvaluateOnNewDocument', { source: `const nativeFetch = window.fetch;
window.fetch = (input, init) => String(input).startsWith('https://api.github.com/') ? Promise.reject(new TypeError('Test connection failure')) : nativeFetch(input, init)` })
    await go('/')
    await eventually("document.documentElement.classList.contains('enhanced')", 'homepage hydration')
    await evaluate("document.querySelector('#github').scrollIntoView({ block: 'center' })")
    await eventually("document.querySelector('.github-stats p')?.textContent.includes('temporarily unavailable')", 'GitHub error feedback')
    assert.equal(await evaluate("document.querySelectorAll('.github-stats dd').length"), 0)
    await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: apiFailure.identifier })
    assert(await evaluate(`[...document.querySelectorAll('a[href="https://www.linkedin.com/in/gonzalo-morales-29500816a/"]')].length === 2`))
    await go('/es/projects/gonix/')
    assert(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'Spanish case study overflow on mobile')
    await evaluate("document.querySelector('.capture-gallery').scrollIntoView({block:'start'})")
    await delay(420)
    await capture('gallery-mobile-es')
    await evaluate("document.querySelector('.capture-open').click()")
    await eventually("document.querySelector('.capture-dialog').open", 'mobile lightbox')
    await delay(200)
    await capture('lightbox-mobile-es')
    await key('Escape', 'Escape', 27)
    const missing = await fetch(origin + '/missing-release-test/')
    assert.equal(missing.status, 404)
    assert.match(await missing.text(), /Página no encontrada/)
    await go('/missing-release-test/')
    await capture('404')
    assert.deepEqual([...errors, ...exceptions.values()], [], 'console while scripts are enabled')
    await send('Page.navigate', { url: 'about:blank' })
    await eventually("location.href === 'about:blank'", 'fresh no-script navigation')
    await send('Emulation.setScriptExecutionDisabled', { value: true })
    await go('/es/')
    assert.match(await evaluate('document.querySelector("h1").textContent'), /Gonzalo/)
    assert(await evaluate(`!!document.querySelector('a[href="/es/projects/gonix/"]')`))
    assert.deepEqual([...errors, ...exceptions.values()], [])
    assert.deepEqual(badResources, [])
    assert.deepEqual([...unexpectedRequests], [], 'Unexpected third-party requests')
    for (const path of ['/robots.txt', '/sitemap.xml', '/media/social.png', '/media/gonix-social.png']) assert((await fetch(origin + path)).ok, path)
    browser.kill()
    await exportRecordings(directory)
    console.log('Passed: opening and reload, shader and reversible scroll, real website hover and shared-art transition, six viewports EN/ES, CLI gallery and keyboard lightbox, all motion modes with reload and system override, Replay Intro, 404, LinkedIn URL, touch, sound, GitHub, no-WebGL, no-JS and console.')
  }
} finally {
  socket?.close()
  const exit = browser.exitCode === null ? new Promise((done) => browser.once('exit', done)) : Promise.resolve()
  browser.kill()
  server.close()
  await Promise.race([exit, delay(2200)])
  await rm(profile, { recursive: true, force: true, maxRetries: 4 }).catch(() => undefined)
}

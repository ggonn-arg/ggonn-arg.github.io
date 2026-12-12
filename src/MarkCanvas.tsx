import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import * as THREE from 'three'
import { applyDissolve, buildParticles } from './dissolve'
import { createMarkGeometry } from './markGeometry'

function reflectionMap() {
  const width = 160
  const height = 80
  const pixels = new Float32Array(width * height * 4)
  const lights = [
    { direction: [-.52, .48, .7], color: [1.45, 1.68, 2.6], tightness: 19 },
    { direction: [.81, .16, .56], color: [.15, .52, 2.7], tightness: 28 },
    { direction: [.32, -.9, .3], color: [.09, .28, 1.9], tightness: 15 },
    { direction: [-.56, .65, -.51], color: [.66, .97, 2.4], tightness: 22 },
  ]
  for (let y = 0; y < height; y++) {
    const latitude = (y / (height - 1) - .5) * Math.PI
    for (let x = 0; x < width; x++) {
      const angle = x / (width - 1) * Math.PI * 2
      const normal = [-Math.cos(angle) * Math.cos(latitude), Math.sin(latitude), -Math.sin(angle) * Math.cos(latitude)]
      const color = [.035, .052, .11]
      for (const light of lights) {
        const dot = normal.reduce((value, axis, i) => value + axis * light.direction[i], 0)
        const contribution = Math.pow(Math.max(0, dot), light.tightness)
        for (let i = 0; i < 3; i++) color[i] += light.color[i] * contribution
      }
      pixels.set([...color, 1], (y * width + x) * 4)
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType)
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.needsUpdate = true
  return texture
}

function brushedFace() {
  return new THREE.MeshPhysicalMaterial({
    color: 0x66788f,
    roughness: .31,
    metalness: .91,
    clearcoat: .75,
    clearcoatRoughness: .20,
  })
}

export default function MarkCanvas({ turn }: { turn: RefObject<number> }) {
  const element = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = element.current
    const plane = canvas?.parentElement
    const figure = plane?.parentElement
    const hero = figure?.closest('.hero')
    if (!canvas || !plane || !figure || !hero) return

    let renderer: THREE.WebGLRenderer
    try {
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })
      if (!context) return
      renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      return
    }

    const geometry = createMarkGeometry()
    if (!geometry) {
      renderer.dispose()
      return
    }
    const mobile = matchMedia('(pointer: coarse)').matches || plane.clientWidth < 500
    renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.2 : 1.65))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.2
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(35, 1, .1, 32)
    camera.position.z = 10.9
    const environment = reflectionMap()
    scene.environment = environment
    scene.environmentIntensity = 1.85
    const fill = new THREE.DirectionalLight(0xb0cdff, 2.25)
    fill.position.set(-3, 6, 5)
    const rim = new THREE.DirectionalLight(0x4677ff, 4.6)
    rim.position.set(5, -1, -2)
    scene.add(fill, rim)

    const tile = new THREE.Group()
    const mark = new THREE.Group()
    tile.scale.set(.074, -.074, .074)
    mark.add(tile)
    mark.rotation.set(.24, -.48, .18)
    scene.add(mark)
    const amount = { value: .98 }
    const phaseTime = { value: 0 }
    const face = brushedFace()
    const edge = new THREE.MeshStandardMaterial({ color: 0xa6bcdd, roughness: .24, metalness: .93 })
    const inlay = new THREE.MeshPhysicalMaterial({ color: 0x070d18, metalness: .48, roughness: .38, clearcoat: .32 })
    applyDissolve(face, amount, true)
    applyDissolve(edge, amount)
    applyDissolve(inlay, amount)
    tile.add(new THREE.Mesh(geometry.base, [face, edge]))
    const symbols = geometry.symbol.map((item) => new THREE.Mesh(item, inlay))
    tile.add(...symbols)

    const particles = buildParticles([geometry.base, ...geometry.symbol], mobile ? 2750 : 6200, amount, phaseTime, renderer.getPixelRatio())
    const cloud = new THREE.Points(particles.geometry, particles.material)
    cloud.frustumCulled = false
    tile.add(cloud)
    let frame = 0
    let previous = 0
    let time = 0
    let visible = false
    let pointerX = 0
    let pointerY = 0
    let dragX = 0
    let dragY = 0
    let drag: { id: number; x: number; y: number; distance: number } | undefined
    let seenAction = turn.current
    let actionStart = -Infinity
    let entryStart: number | undefined
    let timelineSpan = innerHeight * .57
    let lastScroll = 0

    const resize = () => {
      const { clientWidth: width, clientHeight: height } = plane
      if (!width || !height) return
      timelineSpan = Math.max(210, innerHeight * .57)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
      renderer.setSize(width, height, false)
    }
    const render = (stamp: number) => {
      if (document.documentElement.dataset.opening === 'true') {
        entryStart = undefined
        actionStart = -Infinity
        previous = 0
        frame = requestAnimationFrame(render)
        return
      }
      const delta = previous ? Math.min((stamp - previous) / 1000, .20) : 0
      time += delta
      previous = stamp
      const damp = 1 - Math.exp(-delta * (drag ? 15 : 4.8))
      const scroll = THREE.MathUtils.smoothstep(scrollY, timelineSpan * .09, timelineSpan)
      if (document.documentElement.dataset.opening !== 'true') entryStart ??= time
      if (seenAction !== turn.current) {
        seenAction = turn.current
        actionStart = time
        entryStart = time - 2
      }
      if (scroll > .035) {
        actionStart = -Infinity
        entryStart = time - 2
      }
      const gesture = time - actionStart
      const action = gesture < 2.23
      const entrance = entryStart === undefined ? 1 : 1 - THREE.MathUtils.smoothstep(time - entryStart, 0, 1.06)
      const pulse = action
        ? THREE.MathUtils.smoothstep(gesture, 0, .92) * (1 - THREE.MathUtils.smoothstep(gesture, 1.11, 2.23))
        : 0
      amount.value = Math.max(scroll, entrance * .82, pulse) * .985
      phaseTime.value = time
      cloud.visible = amount.value > .009
      const phase = amount.value < .014 ? 'metal'
        : amount.value >= .94 ? 'particles'
          : entrance > .015 || scroll < lastScroll || (action && gesture > 1.11) ? 'rebuilding' : 'dissolving'
      lastScroll = scroll
      if (figure.dataset.phase !== phase) figure.dataset.phase = phase
      const revealTwist = entrance * .31
      mark.rotation.x += (.17 + dragY + .17 * pointerY + .51 * scroll - mark.rotation.x) * damp
      mark.rotation.y += (-.37 + dragX + .24 * pointerX - .80 * scroll + pulse * .82 + revealTwist + Math.sin(time * .56) * .089 - mark.rotation.y) * damp
      mark.rotation.z = .13 - scroll * .37 + Math.sin(time * .64) * .041 - entrance * .12
      mark.position.y = Math.sin(time * .81) * .067 - .23 * scroll
      mark.position.x = .21 * scroll
      fill.position.x = -3 + pointerX * 2.1
      fill.position.y = 6 - pointerY * 1.4
      symbols.forEach((symbol, index) => {
        symbol.position.z = (3 + index * 2) * entrance
      })
      renderer.render(scene, camera)
      if (!figure.dataset.rendered) figure.dataset.rendered = 'true'
      frame = requestAnimationFrame(render)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      previous = 0
      if (visible && !document.hidden && !renderer.getContext().isContextLost()) frame = requestAnimationFrame(render)
    }
    const resizeObserver = new ResizeObserver(resize)
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    const pointer = (event: PointerEvent) => {
      if (drag?.id === event.pointerId) {
        const dx = event.clientX - drag.x
        const dy = event.clientY - drag.y
        dragX += dx * .011
        dragY = Math.max(-1.15, Math.min(1.15, dragY + dy * .009))
        drag.distance += Math.abs(dx) + Math.abs(dy)
        drag.x = event.clientX
        drag.y = event.clientY
      } else if (event.pointerType !== 'touch') {
        pointerX = event.clientX / innerWidth * 2 - 1
        pointerY = event.clientY / innerHeight * 2 - 1
      }
    }
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return
      drag = { id: event.pointerId, x: event.clientX, y: event.clientY, distance: 0 }
      canvas.setPointerCapture(event.pointerId)
      figure.classList.add('is-dragging')
    }
    const end = (event: PointerEvent) => {
      if (drag?.id !== event.pointerId) return
      if (event.type === 'pointerup' && drag.distance < 6) turn.current++
      drag = undefined
      figure.classList.remove('is-dragging')
    }
    const resetPointer = () => { pointerX = 0; pointerY = 0 }
    const loss = (event: Event) => {
      event.preventDefault()
      cancelAnimationFrame(frame)
      delete figure.dataset.rendered
      delete figure.dataset.phase
    }
    resize()
    resizeObserver.observe(plane)
    intersection.observe(plane)
    hero.addEventListener('pointermove', pointer as EventListener, { passive: true })
    hero.addEventListener('pointerleave', resetPointer)
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointerup', end)
    canvas.addEventListener('pointercancel', end)
    canvas.addEventListener('lostpointercapture', end)
    canvas.addEventListener('webglcontextlost', loss)
    canvas.addEventListener('webglcontextrestored', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      intersection.disconnect()
      hero.removeEventListener('pointermove', pointer as EventListener)
      hero.removeEventListener('pointerleave', resetPointer)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointerup', end)
      canvas.removeEventListener('pointercancel', end)
      canvas.removeEventListener('lostpointercapture', end)
      canvas.removeEventListener('webglcontextlost', loss)
      canvas.removeEventListener('webglcontextrestored', sync)
      document.removeEventListener('visibilitychange', sync)
      for (const resource of [geometry.base, ...geometry.symbol, face, edge, inlay, particles.geometry, particles.material, environment]) resource.dispose()
      renderer.dispose()
      // Strict Mode can restart the effect on the same canvas while it is still mounted.
      queueMicrotask(() => { if (!canvas.isConnected) renderer.forceContextLoss() })
      delete figure.dataset.rendered
      delete figure.dataset.phase
    }
  }, [turn])
  return <canvas ref={element} className="optical-canvas" aria-hidden="true" />
}

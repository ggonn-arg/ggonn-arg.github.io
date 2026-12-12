import { useSyncExternalStore } from 'react'

export type MotionMode = 'automatic' | 'full' | 'reduced'
const key = 'gm-motion'
const subscribers = new Set<() => void>()
const system = typeof window === 'undefined' ? null : matchMedia('(prefers-reduced-motion: reduce)')
let mode = read()
let replay = 0

function read(): MotionMode {
  try {
    const saved = typeof window === 'undefined' ? null : localStorage.getItem(key)
    return saved === 'full' || saved === 'reduced' ? saved : 'automatic'
  } catch {
    return 'automatic'
  }
}

function effective() {
  return mode === 'full' || (mode === 'automatic' && system?.matches === false)
}

function update() {
  document.documentElement.dataset.motion = effective() ? 'full' : 'reduced'
  for (const listener of subscribers) listener()
}

if (system) {
  system.addEventListener('change', update)
  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return
    mode = read()
    update()
  })
  update()
}

function subscribe(listener: () => void) {
  subscribers.add(listener)
  return () => { subscribers.delete(listener) }
}

export function setMotionMode(value: MotionMode) {
  mode = value
  try { localStorage.setItem(key, mode) } catch { /* Apply it for the current visit. */ }
  update()
}

export function replayIntro() {
  if (!effective()) return
  window.scrollTo({ top: 0, behavior: 'instant' })
  replay++
  update()
}

export const useMotionMode = () => useSyncExternalStore(subscribe, () => mode, () => 'automatic' as MotionMode)
export const useFullMotion = () => useSyncExternalStore(subscribe, effective, () => false)
export const useIntroReplay = () => useSyncExternalStore(subscribe, () => replay, () => 0)

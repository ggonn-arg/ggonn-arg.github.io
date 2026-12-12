import { useLayoutEffect, useRef, useState } from 'react'
import { Signature } from './Chrome'
import type { Copy } from './content'

const sessionKey = 'gm-opening-v3'
let playedOpening = false
let playedReplay = 0

function isOpeningVisit(replay: number) {
  if (typeof window === 'undefined') return false
  if (replay > playedReplay || new URLSearchParams(location.search).get('intro') === 'replay') return true
  if (playedOpening) return false
  if (location.hash) return false
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  if (navigation?.type === 'reload') return true
  if (navigation?.type === 'back_forward') return false
  try {
    return sessionStorage.getItem(sessionKey) === null
  } catch {
    return !document.referrer.startsWith(location.origin + '/')
  }
}

export function Intro({ copy, replay }: { copy: Copy; replay: number }) {
  const [stage, setStage] = useState<'enter' | 'exit' | 'off'>(() => isOpeningVisit(replay) ? 'enter' : 'off')
  const initial = useRef(stage === 'enter')
  const dismiss = useRef<() => void>(() => undefined)
  const skipButton = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    if (!initial.current) return
    playedOpening = true
    playedReplay = replay
    const root = document.documentElement
    const url = new URL(location.href)
    if (url.searchParams.get('intro') === 'replay') {
      url.searchParams.delete('intro')
      history.replaceState(history.state, '', url)
    }
    root.dataset.opening = 'true'
    if (replay > 0) skipButton.current?.focus({ preventScroll: true })
    try { sessionStorage.setItem(sessionKey, '1') } catch { /* Storage is optional. */ }

    const reveal = window.setTimeout(() => {
      root.dataset.arrival = 'true'
      setStage('exit')
    }, 1310)
    const clear = () => {
      window.clearTimeout(reveal)
      delete root.dataset.opening
    }
    dismiss.current = () => {
      clear()
      setStage('off')
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && root.dataset.opening) dismiss.current()
    }
    const focus = (event: FocusEvent) => {
      if (event.target instanceof Element && !event.target.closest('.intro')) dismiss.current()
    }
    document.addEventListener('keydown', escape)
    document.addEventListener('focusin', focus)
    return () => {
      clear()
      delete root.dataset.arrival
      document.removeEventListener('keydown', escape)
      document.removeEventListener('focusin', focus)
    }
  }, [replay])
  useLayoutEffect(() => {
    if (stage !== 'exit') return
    const safety = window.setTimeout(() => dismiss.current(), 760)
    return () => window.clearTimeout(safety)
  }, [stage])
  if (stage === 'off') return null

  return (
    <div className={`intro opening intro-${stage}`} onAnimationEnd={(event) => {
      if (stage === 'exit' && event.target === event.currentTarget) dismiss.current()
    }}>
      <div className="opening-ray" aria-hidden="true" />
      <div className="opening-assembly">
        <img className="opening-dust" src="/media/gonix-intro.svg" alt="" width="360" height="360" />
        <img className="opening-symbol" src="/media/gonix-optical.svg" alt={copy.markAlt} width="720" height="720" />
        <div className="opening-signature"><Signature /></div>
      </div>
      <button ref={skipButton} className="intro-skip" type="button" onClick={() => {
        dismiss.current()
        document.getElementById('main')?.focus({ preventScroll: true })
      }}>{copy.skipIntro}</button>
    </div>
  )
}

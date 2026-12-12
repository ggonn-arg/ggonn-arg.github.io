import { ScanLine } from 'lucide-react'
import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import type { ComponentType, RefObject } from 'react'
import type { Copy } from './content'
import { useFullMotion, useMotionMode } from './motion'

const MarkCanvas = lazy<ComponentType<{ turn: RefObject<number> }>>(
  () => import('./MarkCanvas').catch(() => ({ default: () => null })),
)

export function OpticalMark({ copy }: { copy: Copy }) {
  const figure = useRef<HTMLElement>(null)
  const turn = useRef(0)
  const [enabled, setEnabled] = useState(false)
  const full = useFullMotion()
  const explicitlyFull = useMotionMode() === 'full'
  const connection = full ? (navigator as Navigator & { connection?: { saveData?: boolean } }).connection : undefined
  const wantWebGL = full && (explicitlyFull || !connection?.saveData)

  useEffect(() => {
    if (!wantWebGL) return
    let inView = false
    let idle = 0
    let timer = 0
    const cancel = () => {
      window.cancelIdleCallback?.(idle)
      clearTimeout(timer)
    }
    function schedule() {
      cancel()
      if (inView && document.documentElement.dataset.opening !== 'true') {
        if (window.requestIdleCallback) idle = window.requestIdleCallback(() => setEnabled(true), { timeout: 1400 })
        else timer = window.setTimeout(() => setEnabled(true), 140)
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      schedule()
    })
    if (figure.current) observer.observe(figure.current)
    const opening = new MutationObserver(schedule)
    opening.observe(document.documentElement, { attributes: true, attributeFilter: ['data-opening'] })
    return () => {
      cancel()
      observer.disconnect()
      opening.disconnect()
    }
  }, [wantWebGL])

  return (
    <figure className="optical-mark" ref={figure}>
      <div className="optical-halo" aria-hidden="true" />
      <div className="optical-plane">
        <img className="optical-fallback" src="/media/gonix-optical.svg" width="720" height="720" alt={copy.markAlt} fetchPriority="high" />
        {wantWebGL && enabled && <Suspense fallback={null}><MarkCanvas turn={turn} /></Suspense>}
      </div>
      <figcaption className="optical-caption">
        <span>Gonix</span>
        <button className="optical-control" type="button" aria-label={copy.rotateMark} title={copy.drag} onClick={() => { turn.current++ }} data-chime>
          <ScanLine size={18} aria-hidden="true" />
        </button>
      </figcaption>
    </figure>
  )
}

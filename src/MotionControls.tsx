import { Activity, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { Copy, Page } from './content'
import { pagePath } from './content'
import { replayIntro, setMotionMode, useFullMotion, useMotionMode } from './motion'
import type { MotionMode } from './motion'

const choices: MotionMode[] = ['automatic', 'full', 'reduced']

export function MotionControls({ page, copy }: { page: Page; copy: Copy }) {
  const disclosure = useRef<HTMLDetailsElement>(null)
  const trigger = useRef<HTMLElement>(null)
  const mode = useMotionMode()
  const full = useFullMotion()
  const settings = copy.motion

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (disclosure.current?.open && event.target instanceof Node && !disclosure.current.contains(event.target)) {
        disclosure.current.open = false
      }
    }
    const escape = (event: KeyboardEvent) => {
      if (!disclosure.current?.open || event.key !== 'Escape') return
      disclosure.current.open = false
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [])

  return (
    <details className="motion-control js-control" ref={disclosure}>
      <summary ref={trigger} className="icon-button" aria-label={settings.title} title={settings.title}>
        <Activity size={17} aria-hidden="true" />
        <span className="motion-status" data-full={full} aria-hidden="true" />
      </summary>
      <div className="motion-panel">
        <fieldset>
          <legend>{settings.title}</legend>
          {choices.map((choice) => (
            <label key={choice}>
              <input type="radio" name="motion" value={choice} checked={mode === choice} onChange={() => setMotionMode(choice)} />
              <span><strong>{settings[choice]}</strong><small>{settings.hints[choice]}</small></span>
            </label>
          ))}
        </fieldset>
        {full && page.project ? (
          <a className="motion-replay" href={`${pagePath(page.locale)}?intro=replay`}><RotateCcw size={15} />{settings.replay}</a>
        ) : (
          <button type="button" className="motion-replay" disabled={!full} onClick={() => {
            if (disclosure.current) disclosure.current.open = false
            replayIntro()
          }}><RotateCcw size={15} />{settings.replay}</button>
        )}
        {!full && <small className="motion-replay-note">{settings.replayHint}</small>}
      </div>
    </details>
  )
}

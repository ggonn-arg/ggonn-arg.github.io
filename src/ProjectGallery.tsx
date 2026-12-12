import { ArrowLeft, ArrowRight, Maximize, Minus, Plus, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { CSSProperties, MouseEvent } from 'react'
import type { Copy, Locale } from './content'
import type { ProjectImage } from './gonix-media'

export function Capture({ asset, locale, sizes, eager = false }: {
  asset: ProjectImage
  locale: Locale
  sizes?: string
  eager?: boolean
}) {
  return (
    <img src={asset.src} srcSet={asset.srcSet} sizes={asset.srcSet ? sizes : undefined}
      width={asset.width} height={asset.height} alt={asset.description[locale]}
      loading={eager ? 'eager' : 'lazy'} decoding="async" draggable={false} />
  )
}

export function ProjectGallery({ items, locale, copy }: {
  items: readonly ProjectImage[]
  locale: Locale
  copy: Copy
}) {
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(false)
  const [open, setOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLAnchorElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const labels = copy.gallery
  const current = items[index]
  if (!current) return null
  const caption = current.description[locale]
  const position = `${index + 1} / ${items.length}`
  const choose = (next: number) => {
    setIndex((next + items.length) % items.length)
    setZoom(false)
    stage.current?.scrollTo(0, 0)
  }
  function show(event: MouseEvent<HTMLAnchorElement>) {
    if (!dialog.current || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    setZoom(false)
    setOpen(true)
    dialog.current.showModal()
  }
  return (
    <section className="capture-gallery section-band" aria-labelledby="capture-heading">
      <div className="frame">
        <div className="section-heading capture-heading">
          <h2 id="capture-heading" className="line-mask"><span data-line>{labels.title}</span></h2>
          <p>{labels.caption}</p>
        </div>
        <figure className="capture-feature">
          <a ref={opener} className="capture-open" href={current.src} onClick={show} aria-label={`${labels.open} · ${caption}`}>
            <Capture key={current.src} asset={current} locale={locale} sizes="(max-width: 820px) 92vw, 83vw" />
            <span aria-hidden="true"><Maximize size={19} /></span>
          </a>
          <figcaption aria-live="polite">{caption}</figcaption>
        </figure>
        <div className="capture-controls js-control">
          <button type="button" className="icon-button" aria-label={labels.previous} onClick={() => choose(index - 1)}><ArrowLeft size={19} /></button>
          <span aria-live="polite">{position}</span>
          <button type="button" className="icon-button" aria-label={labels.next} onClick={() => choose(index + 1)}><ArrowRight size={19} /></button>
        </div>
        <ul className="capture-thumbnails" aria-label={labels.label}>
          {items.map((item, itemIndex) => (
            <li key={item.src}>
              <a href={item.src} title={item.description[locale]} aria-current={itemIndex === index ? 'true' : undefined} onClick={(event) => {
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                choose(itemIndex)
              }}><Capture asset={item} locale={locale} sizes="164px" /></a>
            </li>
          ))}
        </ul>
      </div>
      <dialog ref={dialog} className="capture-dialog" aria-label={labels.label} onClose={() => {
        setOpen(false)
        setZoom(false)
        opener.current?.focus({ preventScroll: true })
      }} onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        choose(index + (event.key === 'ArrowLeft' ? -1 : 1))
      }}>
        <div className="capture-toolbar">
          <div className="capture-tools">
            <button className="icon-button" type="button" aria-label={labels.previous} onClick={() => choose(index - 1)}><ArrowLeft size={20} /></button>
            <span aria-live="polite">{position}</span>
            <button className="icon-button" type="button" aria-label={labels.next} onClick={() => choose(index + 1)}><ArrowRight size={20} /></button>
          </div>
          <div className="capture-tools">
            <button className="icon-button" type="button" aria-label={zoom ? labels.zoomOut : labels.zoomIn} aria-pressed={zoom} onClick={() => {
              setZoom(!zoom)
              if (zoom) stage.current?.scrollTo(0, 0)
            }}>{zoom ? <Minus size={20} /> : <Plus size={20} />}</button>
            <button className="icon-button" type="button" aria-label={copy.close} onClick={() => dialog.current?.close()}><X size={21} /></button>
          </div>
        </div>
        <div className="capture-viewport" ref={stage} data-zoom={zoom} style={{ '--native-width': `${current.width}px` } as CSSProperties}>
          {open && <Capture key={current.src} asset={current} locale={locale} sizes="100vw" />}
        </div>
        <p className="capture-dialog-caption" aria-live="polite">{caption}</p>
      </dialog>
    </section>
  )
}

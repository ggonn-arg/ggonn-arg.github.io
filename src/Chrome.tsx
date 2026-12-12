import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Menu,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { pagePath, profile, sections } from './content'
import type { Copy, Page } from './content'
import { MotionControls } from './MotionControls'
import { TextRoll } from './TextRoll'

export function Signature({ compact = false }: { compact?: boolean }) {
  return (
    <img
      className={compact ? 'signature compact' : 'signature'}
      src={compact ? '/media/signature-compact.svg' : '/media/signature.svg'}
      width={compact ? 142 : 278}
      height={compact ? 57 : 28}
      alt={profile.name}
    />
  )
}

function Languages({ page }: { page: Page }) {
  return (
    <div
      className="languages"
      aria-label={page.locale === 'es' ? 'Idioma' : 'Language'}
    >
      {(['en', 'es'] as const).map((locale) => (
        <a
          key={locale}
          href={pagePath(locale, page.project)}
          lang={locale}
          hrefLang={locale}
          aria-current={page.locale === locale ? 'page' : undefined}
          onClick={(event) => {
            try {
              localStorage.setItem('gm-language', locale)
            } catch {
              /* Storage is optional. */
            }
            const hash = window.location.hash
            if (
              !page.project &&
              /^#[a-z-]+$/.test(hash) &&
              !event.metaKey &&
              !event.ctrlKey &&
              !event.shiftKey &&
              !event.altKey
            ) {
              event.preventDefault()
              location.assign(pagePath(locale) + hash)
            }
          }}
        >
          {locale.toUpperCase()}
        </a>
      ))}
    </div>
  )
}

export function Header({ page, copy }: { page: Page; copy: Copy }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const progress = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState<(typeof sections)[number]>(page.project ? 'projects' : 'home')
  const [sound, setSound] = useState(false)
  const soundEnabled = useRef(false)
  const audio = useRef<AudioContext | null>(null)
  useEffect(() => {
    try {
      soundEnabled.current = localStorage.getItem('gm-sound') === 'on'
      setSound(soundEnabled.current)
    } catch {
      /* Storage is optional. */
    }
    const play = (event: MouseEvent) => {
      if (
        !soundEnabled.current ||
        !(event.target instanceof Element) ||
        !event.target.closest('[data-chime], .site-header a, .menu-dialog a')
      )
        return
      try {
        const context = (audio.current ??= new AudioContext())
        void context
          .resume()
          .then(() => {
            if (!soundEnabled.current || context.state !== 'running') return
            const oscillator = context.createOscillator()
            const volume = context.createGain()
            const now = context.currentTime
            oscillator.type = 'sine'
            oscillator.frequency.setValueAtTime(510, now)
            oscillator.frequency.exponentialRampToValueAtTime(365, now + 0.12)
            volume.gain.setValueAtTime(0.0001, now)
            volume.gain.exponentialRampToValueAtTime(0.036, now + 0.017)
            volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.15)
            oscillator.connect(volume).connect(context.destination)
            oscillator.start(now)
            oscillator.stop(now + 0.16)
          })
          .catch(() => undefined)
      } catch {
        /* Audio is optional. */
      }
    }
    document.addEventListener('click', play)
    return () => {
      document.removeEventListener('click', play)
      if (audio.current) void audio.current.close().catch(() => undefined)
      audio.current = null
      document.documentElement.classList.remove('menu-open')
    }
  }, [])

  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      const amount = Math.max(0, Math.min(1, scrollY / max))
      if (!progress.current) return
      progress.current.style.transform = `scaleX(${amount})`
      progress.current.setAttribute('aria-valuenow', String(Math.round(amount * 100)))
    }
    const queue = () => { if (!frame) frame = requestAnimationFrame(update) }
    const sizes = new ResizeObserver(queue)
    sizes.observe(document.body)
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    queue()
    return () => {
      sizes.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [])

  useEffect(() => {
    if (page.project) return
    const observer = new IntersectionObserver((entries) => {
      const current = entries.find((entry) => entry.isIntersecting && `#${entry.target.id}` === location.hash)
        ?? entries.find((entry) => entry.isIntersecting)
      const destination = sections.find((section) => current?.target.id === section)
      if (destination) setActive(destination)
    }, { rootMargin: '-23% 0px -59% 0px' })
    for (const section of sections) {
      const element = document.getElementById(section)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [page.project])

  const home = pagePath(page.locale)
  const href = (section: string) =>
    page.project ? `${home}#${section}` : `#${section}`
  function close() {
    dialog.current?.close()
  }
  return (
    <>
      <a className="skip-link" href="#main">
        {copy.skip}
      </a>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href={href('home')}>
            <Signature />
          </a>
          <nav className="header-nav" aria-label={copy.menu}>
            <a href={href('about')} aria-current={active === 'about' ? 'location' : undefined}><TextRoll text={copy.nav[1]} /></a>
            <a href={href('projects')} aria-current={active === 'projects' ? 'location' : undefined}><TextRoll text={copy.nav[2]} /></a>
            <a href={href('contact')} aria-current={active === 'contact' ? 'location' : undefined}><TextRoll text={copy.nav[6]} /></a>
          </nav>
          <div className="header-controls">
            <Languages page={page} />
            <MotionControls page={page} copy={copy} />
            <button
              className="sound-control icon-button js-control"
              type="button"
              data-chime
              aria-label={copy.sound}
              title={sound ? copy.soundOn : copy.soundOff}
              aria-pressed={sound}
              onClick={() => {
                const value = !soundEnabled.current
                soundEnabled.current = value
                setSound(value)
                try {
                  localStorage.setItem('gm-sound', value ? 'on' : 'off')
                } catch {
                  /* Storage is optional. */
                }
              }}
            >
              {sound ? <Volume2 size={17} /> : <VolumeX size={17} />}
            </button>
            <button
              ref={toggle}
              className="menu-control js-control"
              type="button"
              aria-haspopup="dialog"
              aria-label={copy.menu}
              aria-expanded={open}
              aria-controls="site-menu"
              data-chime
              data-magnet
              onClick={() => {
                dialog.current?.showModal()
                document.documentElement.classList.add('menu-open')
                setOpen(true)
              }}
            >
              <span>{copy.menu}</span>
              <Menu size={17} />
            </button>
          </div>
        </div>
        <div ref={progress} className="reading-progress" role="progressbar" aria-label={copy.progress} aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} />
      </header>
      <dialog
        id="site-menu"
        ref={dialog}
        className="menu-dialog"
        aria-label={copy.menu}
        onClose={() => {
          document.documentElement.classList.remove('menu-open')
          setOpen(false)
          toggle.current?.focus({ preventScroll: true })
        }}
      >
        <div className="menu-shell">
          <span className="menu-pointer" aria-hidden="true"><ArrowUpRight size={21} /></span>
          <div className="menu-aperture" aria-hidden="true" />
          <div className="menu-top">
            <Signature />
            <button
              className="menu-control"
              type="button"
              onClick={close}
              data-chime
            >
              {copy.close}
              <X size={20} />
            </button>
          </div>
          <nav className="menu-links" aria-label={copy.menu}>
            {sections.map((section, index) => (
              <a
                key={section}
                href={href(section)}
                aria-current={active === section ? 'location' : undefined}
                style={{ animationDelay: `${95 + index * 37}ms` }}
                onClick={() => {
                  close()
                  if (!page.project)
                    requestAnimationFrame(() =>
                      document
                        .getElementById(section)
                        ?.focus({ preventScroll: true }),
                    )
                }}
              >
                <span className="menu-number">0{index + 1}</span>
            <span className="menu-link-name">{copy.nav[index]}</span>
                <ArrowUpRight />
              </a>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  )
}

const subscribeYear = (update: () => void) => {
  window.addEventListener('focus', update)
  return () => window.removeEventListener('focus', update)
}

export function Footer({
  page,
  copy,
  buildYear,
}: {
  page: Page
  copy: Copy
  buildYear: number
}) {
  const year = useSyncExternalStore(
    subscribeYear,
    () => new Date().getFullYear(),
    () => buildYear,
  )
  return (
    <footer className="site-footer">
      <div className="frame footer-inner">
        <a href={pagePath(page.locale)}>
          <Signature />
        </a>
        <nav aria-label={page.locale === 'es' ? 'Pie de página' : 'Footer'}>
          <a href={`${pagePath(page.locale)}#contact`}><TextRoll text={copy.nav[6]} /></a>
          <a href={profile.github}>
            <TextRoll text="GitHub" /> <ArrowUpRight size={13} />
          </a>
          <a href={profile.linkedin} rel="external">
            <TextRoll text="LinkedIn" /> <ArrowUpRight size={13} />
          </a>
          <a href={page.locale === 'es' ? '/privacy.html#spanish' : '/privacy.html#english'}>
            <TextRoll text={copy.privacyPolicy} />
          </a>
          <Languages page={page} />
          <a href="#top">
            <TextRoll text={copy.top} /> <ArrowUp size={14} />
          </a>
        </nav>
        <small>
          © {year} {profile.name}
        </small>
      </div>
    </footer>
  )
}

export function ScrollCue({ text }: { text: string }) {
  return (
    <a className="scroll-cue" href="#projects">
      <span>
        <ArrowDown size={15} />
      </span>
      {text}
    </a>
  )
}

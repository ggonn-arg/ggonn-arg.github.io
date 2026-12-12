import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

gsap.registerPlugin(useGSAP, ScrollTrigger)

export default function Effects() {
  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('all', () => {
      gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((element) => {
        if (element.closest('.study-sheet')) return
        if (element.getBoundingClientRect().top < innerHeight) return
        gsap.from(element, {
          y: 26,
          opacity: 0.35,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: element, start: 'top 93%', once: true },
        })
      })
      gsap.utils.toArray<HTMLElement>('[data-line]').forEach((line) => {
        if (line.getBoundingClientRect().top < innerHeight) return
        gsap.from(line, {
          yPercent: 106,
          rotate: 2.2,
          transformOrigin: 'left bottom',
          duration: .82,
          ease: 'power3.out',
          clearProps: 'transform',
          scrollTrigger: { trigger: line.parentElement, start: 'top 94%', once: true },
        })
      })
      gsap.utils.toArray<HTMLElement>('[data-kinetic]').forEach((block) => {
        if (block.getBoundingClientRect().top < innerHeight) return
        gsap.from(block.querySelectorAll('[data-word]'), {
          yPercent: 109,
          skewY: 5,
          stagger: { amount: .62 },
          ease: 'power2.out',
          scrollTrigger: { trigger: block, start: 'top 93%', end: 'bottom 66%', scrub: .42 },
        })
      })

      const hero = document.querySelector<HTMLElement>('.hero')
      if (hero) {
        const leaveHero = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: hero,
            start: 'top 68px',
            end: () => `+=${innerHeight * .65}`,
            scrub: .32,
            invalidateOnRefresh: true,
          },
        })
        leaveHero
          .to('.hero-first', { xPercent: -21, yPercent: -57, rotate: -3.5, duration: 1 }, 0)
          .to('.hero-last', { xPercent: 16, yPercent: 41, rotate: 2.8, duration: 1 }, 0)
          .to('.hero-atmosphere', { yPercent: 28, scale: 1.26, opacity: .39, duration: 1 }, 0)
          .to('.hero-orbit', { scaleX: 1.5, scaleY: .53, rotation: -38, duration: 1 }, 0)
          .to('.optical-mark', { scale: .87, yPercent: -7, duration: 1 }, 0)
          .to('.hero-info', { y: 38, opacity: .25, duration: .7 }, .3)
      }

      const work = document.querySelector('.projects')
      if (work) {
        const gallery = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: work, start: 'top 97%', end: 'top 28%', scrub: .47 },
        })
        gallery
          .from('.gallery-heading', { xPercent: -8, clipPath: 'inset(0 100% 0 0)', duration: .48 }, 0)
          .from('.project-row-name', { yPercent: 40, clipPath: 'inset(80% 0 0 0)', duration: .78 }, .19)
      }

      const study = document.querySelector('.study-sheet')
      if (study) {
        gsap.timeline({ scrollTrigger: { trigger: study, start: 'top 89%', end: 'center 67%', scrub: .46 } })
          .from('.skill-list li', { x: -38, clipPath: 'inset(0 100% 0 0)', stagger: .2, duration: .67 }, 0)
          .from('.education-grid', { x: 31, clipPath: 'inset(0 0 0 88%)', duration: .72 }, .17)
      }
    })
    media.add(
      '(min-width: 900px) and (pointer: fine) and (hover: hover)',
      () => {
        const lenis = new Lenis({ lerp: 0.115, smoothWheel: true })
        const updateScroll = () => ScrollTrigger.update()
        const tick = (time: number) => lenis.raf(time * 1000)
        lenis.on('scroll', updateScroll)
        gsap.ticker.add(tick)
        const keyboard = (event: KeyboardEvent) => {
          if (
            [
              'Tab',
              'PageDown',
              'PageUp',
              'Home',
              'End',
              'ArrowDown',
              'ArrowUp',
              ' ',
            ].includes(event.key)
          )
            lenis.reset()
        }
        window.addEventListener('keydown', keyboard)
        gsap.utils.toArray<HTMLElement>('[data-image-mask]').forEach((image) => {
          if (image.getBoundingClientRect().top < innerHeight) return
          gsap.fromTo(image, { clipPath: 'inset(19% 8% 19% 8%)' }, {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: { trigger: image, start: 'top bottom', end: 'top 51%', scrub: .52 },
          })
          const photograph = image.querySelector('img')
          if (photograph) {
            gsap.fromTo(photograph, { yPercent: -6, scale: 1.13 }, {
              yPercent: 6, scale: 1.13, ease: 'none',
              scrollTrigger: { trigger: image, start: 'top bottom', end: 'bottom top', scrub: .55 },
            })
          }
        })
        const aperture = document.querySelector('.profile-aperture')
        if (aperture) {
          gsap.to(aperture, {
            yPercent: 19,
            rotation: -6,
            ease: 'none',
            scrollTrigger: { trigger: '.profile-sheet', start: 'top bottom', end: 'bottom top', scrub: true },
          })
        }
        const contact = document.querySelector('.contact')
        if (contact) {
          gsap.from('.contact-arrow', {
            scale: .68,
            rotate: -22,
            ease: 'none',
            scrollTrigger: { trigger: contact, start: 'top 95%', end: 'top 35%', scrub: .45 },
          })
        }
        const chapterTrack =
          document.querySelector<HTMLElement>('.chapter-track')
        const chapterWindow =
          document.querySelector<HTMLElement>('.chapter-window')
        if (chapterTrack && chapterWindow) {
          chapterWindow.classList.add('chapter-motion')
          const distance = () =>
            Math.max(1, chapterTrack.scrollWidth - chapterWindow.clientWidth)
          const rail = gsap.to(chapterTrack, {
            x: () => -distance(),
            ease: 'none',
            scrollTrigger: {
              trigger: chapterWindow,
              start: 'center center',
              end: () => `+=${distance()}`,
              pin: true,
              scrub: 0.35,
              invalidateOnRefresh: true,
            },
          })
          chapterTrack.querySelectorAll<HTMLElement>('.chapter').forEach((chapter) => {
            gsap.timeline({ scrollTrigger: { trigger: chapter, containerAnimation: rail, start: 'left right', end: 'right left', scrub: true } })
              .fromTo(chapter.querySelector('.chapter-number'), { xPercent: -24 }, { xPercent: 23, ease: 'none' }, 0)
              .fromTo(chapter.querySelector('.chapter-trace'), { scale: .72, rotation: -36 }, { scale: 1.28, rotation: 13, ease: 'none' }, 0)
          })
          gsap.to('.chapter-section', {
            backgroundColor: '#172959',
            ease: 'none',
            scrollTrigger: {
              trigger: chapterWindow,
              start: 'top bottom',
              end: 'bottom center',
              scrub: true,
            },
          })
        }
        return () => {
          window.removeEventListener('keydown', keyboard)
          chapterWindow?.classList.remove('chapter-motion')
          gsap.ticker.remove(tick)
          lenis.destroy()
        }
      },
    )
    media.add(
      '(hover: hover) and (pointer: fine)',
      () => {
        const preview = document.querySelector<HTMLElement>('.floating-preview')
        const picture = preview?.querySelector('img')
        const plane = preview?.querySelector('.preview-plane')
        const label = preview?.querySelector('.preview-label')
        const video = preview?.querySelector('video')
        const stopVideo = () => {
          if (!video?.hasAttribute('src')) return
          video.pause()
          video.hidden = true
          video.removeAttribute('src')
          video.load()
        }
        const indicator = document.querySelector<HTMLElement>('.context-cursor')
        const previewX =
          preview &&
          gsap.quickTo(preview, 'x', { duration: 0.35, ease: 'power3.out' })
        const previewY =
          preview &&
          gsap.quickTo(preview, 'y', { duration: 0.35, ease: 'power3.out' })
        const previewTilt = plane && gsap.quickTo(plane, 'rotation', { duration: .42, ease: 'power3.out' })
        const driftX = picture && gsap.quickTo(picture, 'x', { duration: .32, ease: 'power3.out' })
        const driftY = picture && gsap.quickTo(picture, 'y', { duration: .32, ease: 'power3.out' })
        const cursorX =
          indicator &&
          gsap.quickTo(indicator, 'x', { duration: 0.22, ease: 'power3.out' })
        const cursorY =
          indicator &&
          gsap.quickTo(indicator, 'y', { duration: 0.22, ease: 'power3.out' })
        const atmosphere =
          document.querySelector<HTMLElement>('.hero-atmosphere')
        const contactLight = document.querySelector<HTMLElement>('.contact-light')
        let selected: HTMLElement | null = null
        let generation = 0
        let previousPointer: { x: number; y: number; time: number } | undefined
        let easeVelocity = 0
        const menuPointer = document.querySelector('.menu-pointer')
        const menuX = menuPointer && gsap.quickTo(menuPointer, 'x', { duration: .24 })
        const menuY = menuPointer && gsap.quickTo(menuPointer, 'y', { duration: .24 })
        let activeMagnet: HTMLElement | null = null
        let magnetX: ReturnType<typeof gsap.quickTo> | undefined
        let magnetY: ReturnType<typeof gsap.quickTo> | undefined
        const magnets = new Map<
          HTMLElement,
          {
            x: ReturnType<typeof gsap.quickTo>
            y: ReturnType<typeof gsap.quickTo>
          }
        >()
        const leave = () => {
          selected = null
          generation++
          preview?.classList.remove('visible')
          stopVideo()
          indicator?.classList.remove('visible')
          menuPointer?.classList.remove('visible')
          previewTilt?.(0)
          driftX?.(0)
          driftY?.(0)
          previousPointer = undefined
          window.clearTimeout(easeVelocity)
          magnetX?.(0)
          magnetY?.(0)
          activeMagnet = null
        }
        const move = (event: PointerEvent) => {
          if (
            event.pointerType === 'touch' ||
            !(event.target instanceof Element)
          )
            return
          const { clientX: x, clientY: y } = event
          const elapsed = Math.max(12, event.timeStamp - (previousPointer?.time ?? event.timeStamp))
          const vx = (x - (previousPointer?.x ?? x)) / elapsed
          const vy = (y - (previousPointer?.y ?? y)) / elapsed
          previousPointer = { x, y, time: event.timeStamp }
          const row = event.target.closest<HTMLElement>('[data-preview-row]')
          const context = event.target.closest<HTMLElement>('[data-context]')
          const magnet =
            event.target
              .closest<HTMLElement>('[data-magnet]')
              ?.querySelector<HTMLElement>('span') ?? null
          if (magnet !== activeMagnet) {
            magnetX?.(0)
            magnetY?.(0)
            activeMagnet = magnet
            if (magnet && !magnets.has(magnet)) {
              magnets.set(magnet, {
                x: gsap.quickTo(magnet, 'x', { duration: 0.34 }),
                y: gsap.quickTo(magnet, 'y', { duration: 0.34 }),
              })
            }
            const motion = magnet ? magnets.get(magnet) : undefined
            magnetX = motion?.x
            magnetY = motion?.y
          }
          if (magnet?.parentElement) {
            const box = magnet.parentElement.getBoundingClientRect()
            magnetX?.((x - box.left - box.width / 2) * 0.11)
            magnetY?.((y - box.top - box.height / 2) * 0.17)
          }
          if (event.target.closest('.hero')) {
            atmosphere?.style.setProperty(
              '--pointer-x',
              `${(x / innerWidth) * 100}%`,
            )
            atmosphere?.style.setProperty(
              '--pointer-y',
              `${(y / innerHeight) * 100}%`,
            )
          }
          if (contactLight && event.target.closest('.contact')) {
            const bounds = contactLight.getBoundingClientRect()
            contactLight.style.setProperty('--pointer-x', `${(x - bounds.left) / bounds.width * 100}%`)
            contactLight.style.setProperty('--pointer-y', `${(y - bounds.top) / bounds.height * 100}%`)
          }
          const menuLink = event.target.closest('.menu-links a')
          menuPointer?.classList.toggle('visible', Boolean(menuLink))
          if (menuLink) {
            menuX?.(Math.min(innerWidth - 52, x + 18))
            menuY?.(Math.max(6, Math.min(innerHeight - 52, y - 40)))
          }
          if (indicator) {
            const link = event.target.closest('a, button, summary')
            if (row) {
              indicator.classList.remove('link-cursor')
              indicator.textContent = context?.dataset.context ?? row.dataset.previewAction ?? ''
              cursorX?.(
                Math.max(
                  8,
                  Math.min(innerWidth - indicator.offsetWidth - 8, x + 13),
                ),
              )
              cursorY?.(Math.max(8, y - 42))
              indicator.classList.add('visible')
            } else if (link && !link.closest('.site-header, .menu-dialog')) {
              indicator.classList.add('visible', 'link-cursor')
              indicator.textContent = ''
              cursorX?.(Math.min(innerWidth - 12, x + 9))
              cursorY?.(Math.min(innerHeight - 12, y + 9))
            } else indicator.classList.remove('visible')
          }
          if (!preview || !picture || !label) return
          const px = Math.max(
            20,
            Math.min(
              innerWidth - preview.offsetWidth - 20,
              x + (x < innerWidth * 0.59 ? 40 : -preview.offsetWidth - 40),
            ),
          )
          const py = Math.max(
            20,
            Math.min(
              innerHeight - preview.offsetHeight - 20,
              y - preview.offsetHeight * 0.68,
            ),
          )
          if (row !== selected) {
            const transition = ++generation
            stopVideo()
            if (row?.dataset.previewSrc) {
              if (!selected) {
                gsap.set(preview, { x: px, y: py })
                previewX?.(px, px)
                previewY?.(py, py)
              }
              const next = row.dataset.previewSrc
              const content = row.dataset.previewLabel ?? ''
              const sources = row.dataset.previewSrcset
              picture.style.opacity = '.25'
              const image = new Image()
              if (sources) {
                image.sizes = `${Math.ceil(preview.offsetWidth)}px`
                image.srcset = sources
              }
              image.src = next
              void image
                .decode()
                .then(() => {
                  if (generation !== transition) return
                  picture.removeAttribute('srcset')
                  if (sources) {
                    picture.sizes = image.sizes
                    picture.srcset = sources
                  }
                  picture.src = next
                  label.textContent = content
                  picture.style.opacity = '1'
                  preview.classList.add('visible')
                  const clip = row.dataset.previewVideo
                  if (video && clip?.startsWith('/media/') && !clip.includes('..')) {
                    video.src = clip
                    void video.play().then(() => {
                      if (generation === transition) video.hidden = false
                    }).catch(() => undefined)
                  }
                })
                .catch(() => {
                  if (generation === transition)
                    preview.classList.remove('visible')
                })
            } else preview.classList.remove('visible')
            selected = row
          }
          if (row) {
            previewX?.(px)
            previewY?.(py)
            previewTilt?.(gsap.utils.clamp(-3.1, 3.1, vx * 4))
            driftX?.(gsap.utils.clamp(-13, 13, -vx * 13))
            driftY?.(gsap.utils.clamp(-10, 10, -vy * 11))
            window.clearTimeout(easeVelocity)
            easeVelocity = window.setTimeout(() => {
              previewTilt?.(0)
              driftX?.(0)
              driftY?.(0)
            }, 100)
          }
        }
        window.addEventListener('pointermove', move, { passive: true })
        document.documentElement.addEventListener('pointerleave', leave)
        window.addEventListener('scroll', leave, { passive: true })
        return () => {
          leave()
          previewX?.tween.kill()
          previewY?.tween.kill()
          previewTilt?.tween.kill()
          driftX?.tween.kill()
          driftY?.tween.kill()
          menuX?.tween.kill()
          menuY?.tween.kill()
          cursorX?.tween.kill()
          cursorY?.tween.kill()
          magnets.forEach(({ x, y }, element) => {
            x.tween.kill()
            y.tween.kill()
            element.style.removeProperty('transform')
          })
          window.removeEventListener('pointermove', move)
          document.documentElement.removeEventListener('pointerleave', leave)
          window.removeEventListener('scroll', leave)
        }
      },
    )
    return () => media.revert()
  }, [])
  return null
}

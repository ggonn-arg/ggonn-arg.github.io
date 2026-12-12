import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Braces,
  Copy as CopyIcon,
  GitBranch,
  GraduationCap,
  Plus,
  Terminal,
} from 'lucide-react'
import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react'
import { Footer, Header, ScrollCue } from './Chrome'
import { GitHubStats } from './GitHubStats'
import { Intro } from './Intro'
import { OpticalMark } from './OpticalMark'
import { messages, pagePath, profile, projects } from './content'
import type { Copy, Page, Project } from './content'
import { useFullMotion, useIntroReplay } from './motion'
import { Capture, ProjectGallery } from './ProjectGallery'
import { TextRoll } from './TextRoll'
import { publicHttps } from './urls'

const Effects = lazy(() => import('./Effects'))
const subscribe = () => () => undefined
const clientReady = () => true
const serverReady = () => false

function Hero({ copy }: { copy: Copy }) {
  return (
    <section id="home" tabIndex={-1} className="hero">
      <div className="hero-atmosphere" aria-hidden="true" />
      <div className="hero-grain" aria-hidden="true" />
      <div className="frame hero-inner">
        <div className="hero-orbit" aria-hidden="true" />
        <div className="hero-copy">
          <p className="eyebrow hero-kicker"><i />{copy.role}</p>
          <h1 className="hero-name" aria-label={profile.name}>
            <span className="hero-first">
              <span>Gonzalo</span>
            </span>
            <span className="hero-last">
              <span>
                Morales
                <span className="name-period" aria-hidden="true">
                  .
                </span>
              </span>
            </span>
          </h1>
        </div>
        <div className="hero-visual">
          <OpticalMark copy={copy} />
        </div>
        <div className="hero-info">
          <p className="hero-description">{copy.hero}</p>
          <div className="hero-actions">
            <a
              className="button button-primary"
              data-magnet
              data-chime
              href="#projects"
            >
              <span>
                {copy.work}
                <ArrowDownRight size={18} />
              </span>
            </a>
            <a
              className="button button-outline"
              data-magnet
              data-chime
              href="#contact"
            >
              <span>
                {copy.contact}
                <ArrowUpRight size={17} />
              </span>
            </a>
          </div>
        </div>
        <div className="hero-bottom">
          <ScrollCue text={copy.scroll} />
          <a href={profile.github} className="hero-alias">
            <span>
              {profile.alias} / @{profile.handle}
            </span>
            <ArrowUpRight size={13} />
          </a>
        </div>
      </div>
    </section>
  )
}

function ProjectArt({
  project,
  copy,
  locale,
  eager = false,
}: {
  project: Project
  copy: Copy
  locale: Page['locale']
  eager?: boolean
}) {
  return (
    <figure className="project-art">
      <Capture asset={project.cover} locale={locale} sizes="(max-width: 820px) 92vw, 87vw" eager={eager} />
      {project.artwork && <figcaption>{copy.editorial}</figcaption>}
    </figure>
  )
}

function Projects({ copy, page }: { copy: Copy; page: Page }) {
  return (
    <section id="projects" tabIndex={-1} className="projects section-band">
      <div className="frame">
        <div className="section-heading gallery-heading">
          <h2 className="line-mask"><span data-line>{copy.selected}</span></h2>
        </div>
        <div className="project-index">
          {projects.map((project, index) => {
            const detail = project.copy[page.locale]
            const preview = project.preview?.image ?? project.cover
            return (
              <article key={project.slug} className="project-feature">
                <div
                  className="project-row"
                  data-preview-row=""
                  data-preview-src={preview.src}
                  data-preview-srcset={preview.srcSet}
                  data-preview-video={project.preview?.video}
                  data-preview-action={copy.view}
                  data-preview-label={
                    project.artwork ? copy.editorial : preview.description[page.locale]
                  }
                >
                  <span className="project-number">0{index + 1}</span>
                  <div className="project-row-name" data-context={copy.view}>
                    <h3>
                      <a
                        href={pagePath(page.locale, project)}
                        data-context={copy.view}
                      >
                        {project.name}
                      </a>
                    </h3>
                  </div>
                  <p className="project-type">{detail.type}</p>
                  <a
                    className="project-arrow"
                    href={pagePath(page.locale, project)}
                    aria-label={`${copy.caseStudy} · ${project.name}`}
                    data-context={copy.view}
                  >
                    <ArrowUpRight />
                  </a>
                </div>
                <div className="featured-layout">
                  <div className="featured-plates">
                  <a
                    className="featured-image"
                    href={pagePath(page.locale, project)}
                    data-context={copy.view}
                    data-image-mask
                    data-shared-project={project.slug}
                    aria-label={[
                      copy.caseStudy,
                      project.name,
                      project.artwork && copy.editorial,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  >
                    <ProjectArt
                      project={project}
                      copy={copy}
                      locale={page.locale}
                    />
                  </a>
                  {project.teaser && (
                    <figure className="featured-console">
                      <Capture asset={project.teaser} locale={page.locale} />
                      <figcaption>{project.teaser.description[page.locale]}</figcaption>
                    </figure>
                  )}
                  </div>
                  <div className="featured-copy" data-reveal>
                    <p className="feature-intro">{detail.intro}</p>
                    <div className="feature-meta">
                    <ul className="tags" aria-label={copy.skillsTitle}>
                      {project.stack.map((name) => (
                        <li key={name}>{name}</li>
                      ))}
                    </ul>
                    <a
                      className="text-link"
                      data-chime
                      href={pagePath(page.locale, project)}
                    >
                      <TextRoll text={copy.caseStudy} />
                      <ArrowUpRight size={18} />
                    </a>
                    <a className="text-link" href={project.website}>
                      <TextRoll text={copy.official} /><ArrowUpRight size={18} />
                    </a>
                    </div>
                  </div>
                </div>
                <details className="accessible-preview">
                  <summary>{copy.preview}<Plus size={16} /></summary>
                  <figure className="project-art">
                    <Capture asset={preview} locale={page.locale} sizes="(max-width: 820px) 92vw, 550px" />
                    <figcaption>{preview.description[page.locale]}</figcaption>
                  </figure>
                </details>
              </article>
            )
          })}
        </div>
      </div>
      <div className="floating-preview" aria-hidden="true">
        <div className="preview-plane">
          <span className="preview-chrome"><i /><i /><i /></span>
          <img alt="" />
          <video muted loop playsInline preload="none" hidden />
        </div>
        <span className="preview-label" />
      </div>
      <div className="context-cursor" aria-hidden="true" />
    </section>
  )
}

function KineticWords({ text }: { text: string }) {
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(' ').map((word, index) => (
          <span key={index} className="word-mask"><span data-word>{word}</span></span>
        ))}
      </span>
    </>
  )
}

function About({ copy }: { copy: Copy }) {
  return (
    <section id="about" tabIndex={-1} className="section-band about">
      <div className="frame about-grid">
        <h2 className="eyebrow" data-reveal>
          <span className="section-mark" />
          {copy.aboutTitle}
        </h2>
        <div>
          <p className="about-lead" data-kinetic><KineticWords text={copy.aboutBody} /></p>
          <p className="about-alias" data-reveal>{copy.aboutAlias}</p>
        </div>
      </div>
      <div className="profile-aperture" aria-hidden="true" />
    </section>
  )
}

function Skills({ copy }: { copy: Copy }) {
  const icons = [Terminal, Braces, GitBranch]
  return (
    <section id="skills" tabIndex={-1} className="section-band skills">
      <div>
        <div className="section-heading" data-reveal>
          <div>
            <h2 className="eyebrow"><span className="section-mark" />{copy.skillsTitle}</h2>
          </div>
        </div>
        <ul className="skill-list">
          {projects[0].stack.map((skill, index) => {
            const Icon = icons[index]
            return (
              <li key={skill} data-reveal>
                <Icon size={22} aria-hidden="true" />
                <h3>{skill}</h3>
                <p>{copy.skills[index]}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

function Education({ copy }: { copy: Copy }) {
  return (
    <section id="education" tabIndex={-1} className="section-band education">
      <div className="education-grid" data-reveal>
        <div>
          <p className="eyebrow">
            <span className="section-mark" />
            {copy.educationTitle}
          </p>
          <h2>{copy.educationBody}</h2>
          <p>
            {[
              profile.education.institution,
              profile.education.period,
              copy.educationStatus,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        <GraduationCap size={50} strokeWidth={1.1} aria-hidden="true" />
      </div>
    </section>
  )
}

function GitHub({ copy, page }: { copy: Copy; page: Page }) {
  const [gonix] = projects
  return (
    <section id="github" tabIndex={-1} className="section-band github">
      <div className="github-orbit" aria-hidden="true" />
      <div className="frame github-layout">
        <div className="github-intro">
          <h2 className="line-mask"><span data-line>{copy.githubTitle}</span></h2>
          <p>{copy.githubBody}</p>
          <div className="github-links">
            <a className="text-link" href={profile.github}>
              <TextRoll text={`@${profile.handle}`} />
              <ArrowUpRight size={17} />
            </a>
            <a className="text-link" href={`${gonix.repository}/releases`}>
              <TextRoll text={copy.releases} />
              <ArrowUpRight size={17} />
            </a>
            <a className="text-link" href={`${gonix.repository}/activity`}>
              <TextRoll text={copy.activity} />
              <ArrowUpRight size={17} />
            </a>
          </div>
        </div>
        <GitHubStats copy={copy} locale={page.locale} />
      </div>
    </section>
  )
}

function Contact({ copy }: { copy: Copy }) {
  const [status, setStatus] = useState('')
  return (
    <section id="contact" tabIndex={-1} className="section-band contact">
      <div className="contact-light" aria-hidden="true" />
      <div className="frame">
        <div className="contact-layout">
          <div>
            <p className="eyebrow">
              <span className="section-mark" />
              {copy.nav[6]}
            </p>
            <h2>{copy.contactTitle.split('\n').map((line) => <span key={line} className="line-mask"><span data-line>{line}</span></span>)}</h2>
          </div>
          <a
            href={`mailto:${profile.email}`}
            className="contact-arrow"
            aria-label={`${copy.contact} · ${profile.email}`}
            data-magnet
          >
            <span>
              <ArrowUpRight />
            </span>
          </a>
        </div>
        <div className="contact-links">
          <a className="contact-mail" href={`mailto:${profile.email}`}>
            <TextRoll text={profile.email} />
          </a>
          <button
            className="button button-outline js-control"
            type="button"
            data-chime
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(profile.email)
                setStatus(copy.copied)
              } catch {
                setStatus(copy.copyError)
              }
            }}
          >
            <span>
              <CopyIcon size={15} />
              {status === copy.copied ? copy.copied : copy.copy}
            </span>
          </button>
          <a className="text-link" href={profile.github}>
            <TextRoll text="GitHub" /> <ArrowUpRight size={16} />
          </a>
          <a className="text-link linkedin-link" href={profile.linkedin} rel="external">
            <span className="linkedin-icon" aria-hidden="true">in</span>
            <TextRoll text="LinkedIn" /> <ArrowUpRight size={16} />
          </a>
          {profile.resume && (
            <a className="text-link" href={profile.resume} download>
              {copy.resume}
              <ArrowDownRight size={16} />
            </a>
          )}
          {profile.socials
            .filter(({ url }) => publicHttps(url))
            .map(({ name, url }) => (
              <a className="text-link" key={url} href={url}>
                {name}
                <ArrowUpRight size={16} />
              </a>
            ))}
        </div>
        <p className="copy-status" role="status">
          {status}
        </p>
      </div>
    </section>
  )
}

function CaseStudy({
  project,
  page,
  copy,
}: {
  project: Project
  page: Page
  copy: Copy
}) {
  const detail = project.copy[page.locale]
  return (
    <>
      <section id="home" className="case-hero frame" tabIndex={-1}>
        <a
          className="text-link back-link"
          href={`${pagePath(page.locale)}#projects`}
        >
          <ArrowLeft size={16} />
          <TextRoll text={copy.homeLink} />
        </a>
        <div className="case-title">
          <div>
            <p className="eyebrow">
              <span className="section-mark" />
              {detail.type}
            </p>
            <h1 className="line-mask"><span data-line>{project.name}</span></h1>
          </div>
          {project.slug === 'gonix' && (
            <img
              className="gonix-mark"
              src="/media/gonix-mark.svg"
              alt=""
              width="96"
              height="96"
            />
          )}
        </div>
        <div className="case-summary">
          <p>{detail.intro}</p>
          <div>
            <a className="text-link" href={project.repository}>
              <TextRoll text={copy.repository} />
              <ArrowUpRight size={18} />
            </a>
            <a className="text-link" href={project.website}>
              <TextRoll text={copy.official} />
              <ArrowUpRight size={18} />
            </a>
            <a className="text-link" href={`${project.repository}/releases`}><TextRoll text={copy.releases} /><ArrowUpRight size={18} /></a>
          </div>
        </div>
        <div className="case-art" data-image-mask data-shared-project={project.slug}><ProjectArt project={project} copy={copy} locale={page.locale} eager /></div>
      </section>
      <section className="case-overview section-band" aria-labelledby="overview-title">
        <div className="frame">
          <h2 id="overview-title" className="line-mask"><span data-line>{copy.overview.title}</span></h2>
          <p className="overview-lead">{copy.overview.problem}</p>
          <div className="overview-columns">
            <article><h3>{copy.overview.designTitle}</h3><p>{copy.overview.design}</p></article>
            <article><h3>{copy.overview.securityTitle}</h3><p>{copy.overview.security}</p></article>
          </div>
          <p className="release-note">{copy.overview.version}</p>
        </div>
      </section>
      <section
        className="chapter-section section-band"
        aria-labelledby="chapters-title"
      >
        <div className="frame">
          <div className="section-heading">
            <h2 id="chapters-title" className="line-mask"><span data-line>{copy.chapters}</span></h2>
          </div>
        </div>
        <div className="chapter-window frame">
          <div className="chapter-track">
            {detail.chapters.map((chapter, index) => (
              <article className="chapter" key={chapter.label}>
                <span className="eyebrow">
                  <span className="section-mark" />
                  {chapter.label}
                </span>
                <span className="chapter-number" aria-hidden="true">
                  0{index + 1}
                </span>
                <div className={`chapter-trace trace-${index % 3}`} aria-hidden="true"><i /><i /><i /></div>
                <div>
                  <h3>{chapter.title}</h3>
                  <p>{chapter.summary}</p>
                </div>
                {chapter.image && (
                  <figure className="chapter-capture">
                    <Capture asset={chapter.image} locale={page.locale} />
                  </figure>
                )}
              </article>
            ))}
          </div>
        </div>
      </section>
      <ProjectGallery items={project.media} locale={page.locale} copy={copy} />
      <section className="section-band case-notes">
        <div className="frame about-grid" data-reveal>
          <p className="eyebrow">
            <span className="section-mark" />
            {copy.architecture}
          </p>
          <div>
            <h2>{copy.architectureBody}</h2>
            <ul className="tags">
              {project.stack.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
            <a href={`${project.repository}#readme`} className="text-link">
              {copy.sources}
              <ArrowUpRight size={18} />
            </a>
          </div>
        </div>
      </section>
      <section className="case-stats section-band" aria-label={copy.githubTitle}>
        <div className="frame"><h2>{copy.githubTitle}</h2><GitHubStats copy={copy} locale={page.locale} projectOnly /></div>
      </section>
      <div className="frame case-end">
        <a className="text-link" href={`${pagePath(page.locale)}#projects`}>
          <TextRoll text={copy.homeLink} />
          <ArrowRight size={18} />
        </a>
      </div>
    </>
  )
}

export default function App({
  page,
  buildYear,
}: {
  page: Page
  buildYear: number
}) {
  const copy = messages[page.locale]
  const interactive = useSyncExternalStore(subscribe, clientReady, serverReady)
  const showEffects = useFullMotion()
  const replay = useIntroReplay()
  useEffect(() => {
    document.documentElement.classList.add('enhanced')
    document.documentElement.lang = page.locale
  }, [page.locale])
  return (
    <div id="top" className={page.project ? 'case-page' : 'home-page'}>
      <Header page={page} copy={copy} />
      <main id="main" tabIndex={-1}>
        {page.project ? (
          <CaseStudy project={page.project} page={page} copy={copy} />
        ) : (
          <>
            <Hero copy={copy} />
            <Projects copy={copy} page={page} />
            <div className="profile-sheet">
              <About copy={copy} />
              <div className="frame study-sheet">
                <Skills copy={copy} />
                <Education copy={copy} />
              </div>
            </div>
            <GitHub copy={copy} page={page} />
            <Contact copy={copy} />
          </>
        )}
      </main>
      <Footer page={page} copy={copy} buildYear={buildYear} />
      {!page.project && interactive && showEffects && <Intro key={replay} copy={copy} replay={replay} />}
      {showEffects && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
    </div>
  )
}

import { renderToString } from 'react-dom/server'
import App from './App'
import { NotFound } from './NotFound'
import { messages, pagePath, profile, projects } from './content'
import type { Locale, Page } from './content'

const locales = ['en', 'es'] as const
const url = (locale: Locale, project?: Page['project']) =>
  profile.site + pagePath(locale, project)
const people = {
  '@type': 'Person',
  '@id': `${profile.site}/#gonzalo-morales`,
  name: profile.name,
  alternateName: profile.alias,
  url: `${profile.site}/`,
  sameAs: [profile.github, profile.linkedin],
}
const site = {
  '@type': 'WebSite',
  '@id': `${profile.site}/#website`,
  name: `${profile.name} — Portfolio`,
  url: `${profile.site}/`,
  inLanguage: locales,
}
const escape = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (match) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[
        match
      ] ?? match,
  )

function render(page: Page) {
  const { locale, project } = page
  const canonical = url(locale, project)
  const title = project
    ? `${project.copy[locale].title} | ${profile.name}`
    : `${profile.name} — ${locale === 'en' ? 'Software Developer' : 'Desarrollador de Software'}`
  const description = project
    ? project.copy[locale].intro
    : messages[locale].hero
  const image =
    profile.site + (project ? '/media/gonix-social.png' : '/media/social.png')
  const links = locales
    .map(
      (item) =>
        `<link rel="alternate" hreflang="${item}" href="${url(item, project)}">`,
    )
    .join('\n    ')
  const subject = project
    ? {
        '@type': 'SoftwareApplication',
        name: project.name,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Windows',
        author: { '@id': people['@id'] },
        url: project.website,
        description,
        sameAs: [project.repository],
      }
    : { '@id': people['@id'] }
  const graph = JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [
      people,
      site,
      {
        '@type': project ? 'WebPage' : 'ProfilePage',
        name: title,
        url: canonical,
        inLanguage: locale,
        description,
        isPartOf: { '@id': site['@id'] },
        mainEntity: subject,
      },
    ],
  }).replace(/</g, '\\u003c')
  const verification = [
    '<meta name="google-adsense-account" content="ca-pub-8497484963386778">',
    profile.verification.google &&
      `<meta name="google-site-verification" content="${escape(profile.verification.google)}">`,
    profile.verification.bing &&
      `<meta name="msvalidate.01" content="${escape(profile.verification.bing)}">`,
  ].filter(Boolean)
  return {
    path: pagePath(locale, project),
    lang: locale,
    url: canonical,
    alternates: locales.map((item) => ({
      lang: item,
      url: url(item, project),
    })),
    body: renderToString(<App page={page} buildYear={buildYear} />),
    head: [
      `<title>${escape(title)}</title>`,
      `<meta name="description" content="${escape(description)}">`,
      `<link rel="canonical" href="${canonical}">`,
      links,
      `<link rel="alternate" hreflang="x-default" href="${url('en', project)}">`,
      `<meta property="og:type" content="${project ? 'website' : 'profile'}">`,
      `<meta property="og:title" content="${escape(title)}">`,
      `<meta property="og:description" content="${escape(description)}">`,
      `<meta property="og:url" content="${canonical}">`,
      `<meta property="og:locale" content="${locale === 'en' ? 'en_US' : 'es_AR'}">`,
      `<meta property="og:image" content="${image}">`,
      '<meta property="og:image:width" content="1200">',
      '<meta property="og:image:height" content="630">',
      `<meta property="og:image:alt" content="${escape(project ? project.name : profile.name)}">`,
      '<meta name="twitter:card" content="summary_large_image">',
      `<meta name="twitter:title" content="${escape(title)}">`,
      `<meta name="twitter:description" content="${escape(description)}">`,
      `<meta name="twitter:image" content="${image}">`,
      `<meta name="twitter:image:alt" content="${escape(project ? project.cover.description[locale] : profile.name)}">`,
      `<script type="application/ld+json">${graph}</script>`,
      ...verification,
    ].join('\n    '),
  }
}

export const buildYear = new Date().getUTCFullYear()
export const notFound = renderToString(<NotFound />)
export const renderedPages = locales.flatMap((locale) => [
  render({ locale }),
  ...projects.map((project) => render({ locale, project })),
])
export const siteUrl = profile.site

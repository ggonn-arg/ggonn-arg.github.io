import { cliFrames, gonixGallery, websiteImage } from './gonix-media.ts'
import type { ProjectImage } from './gonix-media.ts'

export const profile = {
  name: 'Gonzalo Morales',
  alias: 'Gonix',
  handle: 'ggonn-arg',
  email: 'gonzaamorales36@gmail.com',
  github: 'https://github.com/ggonn-arg',
  linkedin: 'https://www.linkedin.com/in/gonzalo-morales-29500816a/',
  site: 'https://ggonn-arg.github.io',
  resume: null as string | null,
  socials: [] as { name: string; url: string }[],
  education: {
    institution: null as string | null,
    period: null as string | null,
  },
  verification: { google: '', bing: '' },
}

export type Locale = 'en' | 'es'
export type Chapter = { title: string; summary: string; label: string; image?: ProjectImage }
export type Project = {
  slug: string
  name: string
  repository: string
  website: string
  cover: ProjectImage
  preview?: { image: ProjectImage; video?: string }
  teaser?: ProjectImage
  artwork: boolean
  media: readonly ProjectImage[]
  stack: readonly string[]
  copy: Record<
    Locale,
    { title: string; type: string; intro: string; chapters: readonly Chapter[] }
  >
}

export const projects: readonly Project[] = [
  {
    slug: 'gonix',
    name: 'Gonix',
    repository: 'https://github.com/ggonn-arg/gonix',
    website: 'https://ggonn-arg.github.io/gonix/',
    cover: websiteImage,
    preview: { image: websiteImage },
    teaser: cliFrames.menu,
    artwork: false,
    media: gonixGallery,
    stack: ['PowerShell', 'JSON', 'GitHub Actions'],
    copy: {
      en: {
        title: 'Gonix — a closer look',
        type: 'Open-source Windows utility',
        intro:
          'A console utility for configuring Windows. Review privacy, system and performance settings, apply profiles or individual changes, and use the history to restore supported settings.',
        chapters: [
          {
            title: 'Review the change',
            summary:
              'Profiles group related changes. Individual settings can be inspected before applying, and the dry-run mode shows what a selected profile would do.',
            label: 'Preview',
            image: cliFrames.profiles,
          },
          {
            title: 'Keep a history',
            summary:
              'Supported changes are grouped into batches. The history records their previous values so the user can review what was applied.',
            label: 'History',
            image: cliFrames.history,
          },
          {
            title: 'Restore what’s supported',
            summary:
              'Compatible batches can be reverted from the history. Cleanup, repairs and app installations are outside that undo history.',
            label: 'Restore',
            image: cliFrames.reverted,
          },
        ],
      },
      es: {
        title: 'Gonix — en detalle',
        type: 'Herramienta de código abierto para Windows',
        intro:
          'Una herramienta de consola para configurar Windows. Permite revisar ajustes de privacidad, sistema y rendimiento, aplicar perfiles o cambios individuales y restaurar ajustes compatibles desde el historial.',
        chapters: [
          {
            title: 'Revisar el cambio',
            summary:
              'Los perfiles agrupan cambios relacionados. Podés inspeccionar los ajustes individuales y simular un perfil para ver qué haría antes de aplicarlo.',
            label: 'Vista previa',
            image: cliFrames.profiles,
          },
          {
            title: 'Conservar el historial',
            summary:
              'Los cambios compatibles se agrupan por lote. El historial registra sus valores anteriores para que puedas revisar lo aplicado.',
            label: 'Historial',
            image: cliFrames.history,
          },
          {
            title: 'Restaurar ajustes compatibles',
            summary:
              'Podés revertir lotes compatibles desde el historial. La limpieza, las reparaciones y la instalación de aplicaciones quedan fuera de ese historial de reversión.',
            label: 'Restaurar',
            image: cliFrames.reverted,
          },
        ],
      },
    },
  },
]

export const messages = {
  en: {
    role: 'SOFTWARE DEVELOPER',
    hero: 'Software developer studying for a technical degree in Software Development, with an interest in cybersecurity.',
    work: 'Explore my work',
    contact: 'Get in touch',
    scroll: 'Scroll to explore',
    skip: 'Skip to content',
    skipIntro: 'Skip intro',
    loading: 'Loading',
    menu: 'Menu',
    close: 'Close',
    sound: 'Interaction sound',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    motion: {
      title: 'Motion preferences', automatic: 'Automatic', full: 'Full Experience', reduced: 'Reduced Motion',
      hints: { automatic: 'Follow your system settings', full: 'Play all cinematic effects', reduced: 'Limit motion on this site' },
      replay: 'Replay Intro', replayHint: 'Choose a mode with motion to replay the intro.',
    },
    nav: [
      'Home',
      'About',
      'Projects',
      'Skills',
      'Education',
      'GitHub',
      'Contact',
    ],
    selected: 'Selected work',
    caseStudy: 'View case study',
    preview: 'Preview',
    view: 'View project',
    editorial: 'Editorial artwork',
    gallery: {
      title: 'Gonix in use', label: 'Screenshot gallery', previous: 'Previous image', next: 'Next image',
      open: 'Open screenshot', zoomIn: 'Zoom in', zoomOut: 'Zoom out', caption: 'Website and command-line interface',
    },
    overview: {
      title: 'Project overview',
      problem: 'Windows settings are spread across several tools. Gonix brings selected settings, profiles and supported undo operations into one PowerShell console workflow.',
      designTitle: 'Design decisions',
      design: 'JSON catalogs describe settings and profiles separately from the PowerShell modules that apply them. The console lets users browse descriptions and risk levels, and offers dry runs for profiles.',
      securityTitle: 'Security and transparency',
      security: 'The source is published under the MIT license. GitHub Actions runs checks and publishes archives with SHA-256 checksums. WinGet handles application management, and the history records compatible changes that Gonix can restore.',
      version: 'The software screenshots show the command-line interface from Gonix 1.1.0. The website appears in Spanish.',
    },
    repository: 'Source code',
    official: 'Official site',
    aboutTitle: 'About me',
    aboutBody:
      'I’m Gonzalo Morales, a developer studying for a technical degree in Software Development. I’m interested in cybersecurity and in building tools that make system changes easier to understand.',
    aboutAlias:
      'I also go by Gonix, the name of my open-source Windows project.',
    skillsTitle: 'Skills & technologies',
    skills: [
      'Console interface and system operations',
      'Settings catalogs and profiles',
      'Automated release builds',
    ],
    educationTitle: 'Education',
    educationBody: 'Technical degree in Software Development',
    educationStatus: 'Currently studying',
    githubTitle: 'Open source on GitHub',
    githubBody:
      'Explore the source, releases and public activity behind Gonix.',
    githubProfile: 'GitHub profile',
    releases: 'Releases',
    activity: 'Repository activity',
    statsLoading: 'Loading public GitHub data…',
    statsError: 'GitHub data is temporarily unavailable.',
    updated: 'Updated',
    repos: 'Public repositories',
    stars: 'Gonix stars',
    forks: 'Gonix forks',
    release: 'Latest stable release',
    downloads: 'Downloads of gonix.zip',
    downloadsScope: 'Official ZIP only, for the latest stable release. Counts downloads.',
    contactTitle: 'Have something\nin mind?',
    copy: 'Copy email',
    copied: 'Email copied',
    copyError: 'Select the email address to copy it.',
    top: 'Back to top',
    resume: 'Download résumé',
    homeLink: 'Back to projects',
    privacyPolicy: 'Privacy policy',
    markAlt: 'Gonix emblem, a terminal prompt on a rounded metal key',
    rotateMark: 'Transform the Gonix emblem',
    chapters: 'How Gonix works',
    architecture: 'Under the hood',
    architectureBody:
      'PowerShell modules handle the menus, settings engine and history. JSON catalogs describe settings and profiles. The release workflow runs checks and publishes archives with SHA-256 checksums.',
    sources: 'Project documentation',
    progress: 'Reading progress',
    drag: 'Click to dissolve and rebuild. Drag to rotate.',
  },
  es: {
    role: 'DESARROLLADOR DE SOFTWARE',
    hero: 'Desarrollador y estudiante de Tecnicatura en Desarrollo de Software, con interés en ciberseguridad.',
    work: 'Explorar proyectos',
    contact: 'Contactarme',
    scroll: 'Desplazate para explorar',
    skip: 'Saltar al contenido',
    skipIntro: 'Omitir intro',
    loading: 'Cargando',
    menu: 'Menú',
    close: 'Cerrar',
    sound: 'Sonido de interacción',
    soundOn: 'Sonido activado',
    soundOff: 'Sonido desactivado',
    motion: {
      title: 'Preferencias de movimiento', automatic: 'Automático', full: 'Experiencia completa', reduced: 'Movimiento reducido',
      hints: { automatic: 'Sigue la configuración del sistema', full: 'Reproduce todos los efectos cinematográficos', reduced: 'Limita el movimiento en este sitio' },
      replay: 'Reproducir introducción', replayHint: 'Elegí un modo con movimiento para reproducir la introducción.',
    },
    nav: [
      'Inicio',
      'Sobre mí',
      'Proyectos',
      'Tecnologías',
      'Formación',
      'GitHub',
      'Contacto',
    ],
    selected: 'Proyectos destacados',
    caseStudy: 'Ver caso de estudio',
    preview: 'Vista previa',
    view: 'Ver proyecto',
    editorial: 'Composición editorial',
    gallery: {
      title: 'Gonix en uso', label: 'Galería de capturas', previous: 'Imagen anterior', next: 'Imagen siguiente',
      open: 'Abrir captura', zoomIn: 'Ampliar', zoomOut: 'Reducir ampliación', caption: 'Sitio web e interfaz de consola',
    },
    overview: {
      title: 'Descripción del proyecto',
      problem: 'Los ajustes de Windows están repartidos entre varias herramientas. Gonix reúne una selección de ajustes, perfiles y operaciones de reversión compatibles en una consola de PowerShell.',
      designTitle: 'Decisiones de desarrollo',
      design: 'Los catálogos JSON describen los ajustes y perfiles por separado de los módulos de PowerShell que los aplican. La consola permite consultar descripciones y niveles de riesgo y simular la aplicación de perfiles.',
      securityTitle: 'Seguridad y transparencia',
      security: 'El código fuente se publica bajo la licencia MIT. GitHub Actions ejecuta verificaciones y publica archivos con sumas SHA-256. WinGet gestiona aplicaciones y el historial registra los cambios compatibles que Gonix puede restaurar.',
      version: 'Las capturas del software muestran la interfaz de consola de Gonix 1.1.0. El sitio oficial aparece en español.',
    },
    repository: 'Código fuente',
    official: 'Sitio oficial',
    aboutTitle: 'Sobre mí',
    aboutBody:
      'Soy Gonzalo Morales, desarrollador y estudiante de Tecnicatura en Desarrollo de Software. Me interesan la ciberseguridad y las herramientas que ayudan a entender mejor los cambios en un sistema.',
    aboutAlias:
      'También uso el alias Gonix, que da nombre a mi proyecto de código abierto para Windows.',
    skillsTitle: 'Tecnologías y habilidades',
    skills: [
      'Interfaz de consola y operaciones del sistema',
      'Catálogos de ajustes y perfiles',
      'Compilación automatizada de versiones',
    ],
    educationTitle: 'Formación',
    educationBody: 'Tecnicatura en Desarrollo de Software',
    educationStatus: 'En curso',
    githubTitle: 'Código abierto en GitHub',
    githubBody:
      'Explorá el código, las versiones y la actividad pública de Gonix.',
    githubProfile: 'Perfil de GitHub',
    releases: 'Versiones',
    activity: 'Actividad del repositorio',
    statsLoading: 'Cargando datos públicos de GitHub…',
    statsError: 'Los datos de GitHub no están disponibles temporalmente.',
    updated: 'Actualización',
    repos: 'Repositorios públicos',
    stars: 'Estrellas de Gonix',
    forks: 'Forks de Gonix',
    release: 'Última versión estable',
    downloads: 'Descargas de gonix.zip',
    downloadsScope: 'Solo el ZIP oficial de la última versión estable. Cuenta descargas.',
    contactTitle: '¿Tenés algo\nen mente?',
    copy: 'Copiar correo',
    copied: 'Correo copiado',
    copyError: 'Seleccioná la dirección para copiarla.',
    top: 'Volver arriba',
    resume: 'Descargar currículum',
    homeLink: 'Volver a proyectos',
    privacyPolicy: 'Política de privacidad',
    markAlt: 'Emblema de Gonix, un símbolo de terminal sobre una tecla metálica redondeada',
    rotateMark: 'Transformar el emblema de Gonix',
    chapters: 'Cómo funciona Gonix',
    architecture: 'Arquitectura',
    architectureBody:
      'Los módulos de PowerShell gestionan los menús, el motor de ajustes y el historial. Los catálogos JSON describen los ajustes y perfiles. El flujo de publicación ejecuta verificaciones y publica archivos con sumas SHA-256.',
    sources: 'Documentación del proyecto',
    progress: 'Progreso de lectura',
    drag: 'Hacé clic para disolver y reconstruir. Arrastrá para girar.',
  },
} as const

export type Copy = (typeof messages)[Locale]
export const sections = [
  'home',
  'about',
  'projects',
  'skills',
  'education',
  'github',
  'contact',
] as const
export type Page = { locale: Locale; project?: Project }

export function pagePath(locale: Locale, project?: Project) {
  const prefix = locale === 'es' ? '/es' : ''
  return project ? `${prefix}/projects/${project.slug}/` : `${prefix}/`
}

export function getPage(path: string): Page | undefined {
  const normalized = path.endsWith('/') ? path : `${path}/`
  for (const locale of ['en', 'es'] as const) {
    if (normalized === pagePath(locale)) return { locale }
    const project = projects.find(
      (item) => normalized === pagePath(locale, item),
    )
    if (project) return { locale, project }
  }
}

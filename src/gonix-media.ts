import type { Locale } from './content.ts'

export type ProjectImage = {
  src: string
  width: number
  height: number
  srcSet?: string
  description: Record<Locale, string>
}

function cli(file: string, width: number, height: number, en: string, es: string): ProjectImage {
  return { src: `/media/gonix/${file}.webp`, width, height, description: { en, es } }
}

export const websiteImage: ProjectImage = {
  src: '/media/gonix/website.webp',
  srcSet: '/media/gonix/website-720.webp 720w, /media/gonix/website.webp 1440w',
  width: 1440, height: 900,
  description: { en: 'Official Gonix homepage in Spanish', es: 'Portada del sitio oficial de Gonix en español' },
}

export const cliFrames = {
  menu: cli('menu', 588, 578, 'Gonix 1.1.0 command-line main menu', 'Menú principal de la consola de Gonix 1.1.0'),
  profiles: cli('perfiles', 520, 246, 'Profile list with descriptions and configuration import', 'Lista de perfiles con descripciones e importación de configuración'),
  settings: cli('ajustes', 500, 383, 'Individual settings grouped by category', 'Ajustes individuales agrupados por categoría'),
  search: cli('busqueda', 520, 211, 'Search prompt for a setting by name, description or ID', 'Búsqueda de ajustes por nombre, descripción o ID'),
  privacy: cli('privacidad', 520, 271, 'Privacy settings with current state and risk labels', 'Ajustes de privacidad con estado y nivel de riesgo'),
  system: cli('sistema', 520, 271, 'System settings with applied and pending states', 'Ajustes del sistema con estados aplicado y pendiente'),
  performance: cli('rendimiento-red', 520, 197, 'Performance and network settings with risk indicators', 'Ajustes de rendimiento y red con indicadores de riesgo'),
  history: cli('historial', 520, 323, 'History and undo menu showing changes grouped by batch', 'Menú de historial y reversión con los cambios agrupados por lote'),
  reverted: cli('ajustes-revertidos', 520, 83, 'A setting reverted by Windows, with confirmation before reapplying', 'Un ajuste revertido por Windows, con confirmación antes de reaplicarlo'),
  apps: cli('aplicaciones', 500, 134, 'Applications and startup management menu', 'Menú de aplicaciones y administración del inicio'),
  winget: cli('winget', 580, 293, 'WinGet categories, updates and source management menu', 'Categorías, actualizaciones y administración de fuentes de WinGet'),
  maintenance: cli('mantenimiento', 566, 398, 'System cleanup and repair menu', 'Menú de limpieza y reparación del sistema'),
  updates: cli('windows-update', 520, 184, 'Windows Update menu with time-limited pause and resume options', 'Menú de Windows Update con opciones para pausar por un plazo y reanudar'),
  restorePoint: cli('punto-restauracion', 520, 90, 'Windows restore point creation in progress', 'Creación de un punto de restauración de Windows en curso'),
  languages: cli('idioma', 654, 144, 'Console language selector for Spanish and English', 'Selector de idioma de la consola para español e inglés'),
}

export const gonixGallery = [websiteImage, ...Object.values(cliFrames)]

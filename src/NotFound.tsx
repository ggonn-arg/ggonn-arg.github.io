import { ArrowLeft } from 'lucide-react'
import { Signature } from './Chrome'
import { pagePath } from './content'

export function NotFound() {
  return (
    <main className="not-found">
      <div className="not-found-light" aria-hidden="true" />
      <div className="frame not-found-inner">
        <a href="/"><Signature /></a>
        <h1><span>404</span> Page not found</h1>
        <p>This address doesn’t have a page.</p>
        <p lang="es"><strong>Página no encontrada.</strong> Esta dirección no tiene una página.</p>
        <div className="not-found-actions">
          <a className="button button-primary" href={pagePath('en')}><ArrowLeft size={17} /> Back to home</a>
          <a className="button button-outline" href={pagePath('es')} lang="es"><ArrowLeft size={17} /> Volver al inicio</a>
        </div>
      </div>
    </main>
  )
}

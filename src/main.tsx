import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import App from './App'
import { getPage } from './content'
import './index.css'
import './cinematic.css'
import './release.css'


const page = getPage(location.pathname) ?? { locale: 'en' }
const root = document.getElementById('root')
if (root) {
  const buildYear = Number(root.dataset.year) || new Date().getFullYear()
  const view = (
    <StrictMode>
      <App page={page} buildYear={buildYear} />
    </StrictMode>
  )
  if (root.hasChildNodes() && root.firstElementChild) hydrateRoot(root, view)
  else createRoot(root).render(view)
}

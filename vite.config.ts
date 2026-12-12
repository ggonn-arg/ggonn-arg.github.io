import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { getPage } from './src/content.ts'

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  appType: 'mpa',
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), {
    name: 'portfolio-static-routes',
    configureServer(server) {
      server.middlewares.use((request, _response, next) => {
        if (request.url) {
          const url = new URL(request.url, 'http://localhost')
          if (url.pathname !== '/' && getPage(url.pathname)) request.url = '/index.html' + url.search
        }
        next()
      })
    },
    configurePreviewServer(server) {
      const missing = resolve(server.config.root, server.config.build.outDir, '404.html')
      return () => {
        server.middlewares.use(async (request, response, next) => {
          const pathname = request.url?.split('?')[0] ?? ''
          const document = !pathname.split('/').at(-1)?.includes('.') || pathname.endsWith('.html')
          const page = getPage(pathname.replace(/\/index\.html$/, '/'))
          if (page || !document || !['GET', 'HEAD'].includes(request.method ?? '')) return next()
          try {
            const body = await readFile(missing)
            response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' })
            response.end(request.method === 'HEAD' ? undefined : body)
          } catch {
            next()
          }
        })
      }
    },
  }],
})

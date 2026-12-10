import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createBffHandler } from './server/bff.js'

const bffPlugin = {
  name: 'spppapd-bff',
  configureServer(server) {
    server.middlewares.use((_req, res, next) => {
      // Vite's development CSS HMR injects style elements; production CSP does not.
      res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ws:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
      next()
    })
    const bff = createBffHandler()
    server.middlewares.use((req, res, next) => {
      bff(req, res).then((handled) => {
        if (!handled) next()
      }).catch(() => {
        if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
        res.end('Internal server error')
      })
    })
  },
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  const allowedHosts = env.VITE_ALLOWED_HOSTS
    ? env.VITE_ALLOWED_HOSTS.split(',').map((host) => host.trim())
    : true

  return {
    plugins: [react(), bffPlugin],
    server: {
      host: true,
      port: 5173,
      allowedHosts: allowedHosts,
    },
  }
})

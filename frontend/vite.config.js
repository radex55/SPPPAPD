import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { createBffHandler } from './core/server/bff.js'
import { createSourceResolver } from './core/middlewares/source-resolver.js'
import { buildOutputPlugin } from './core/middlewares/public-build.js'
import { fileURLToPath } from 'node:url'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const forbiddenPage = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>403 — Akses ditolak</title>
  <style>
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f3f6fb;color:#1c2b40;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
    main{width:min(100%,520px);padding:40px;border:1px solid #e1e7f0;border-radius:18px;background:#fff;box-shadow:0 18px 50px #23395b12;text-align:center}
    .code{display:grid;place-items:center;width:64px;height:64px;margin:0 auto 20px;border-radius:18px;background:#fff1f0;color:#b42318;font-size:20px;font-weight:800}
    .eyebrow{margin:0 0 8px;color:#b42318;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}
    h1{margin:0 0 10px;font-size:26px;line-height:1.2}p{margin:0;color:#617087}
    a{display:inline-flex;margin-top:26px;padding:11px 18px;border-radius:9px;background:#3157b7;color:#fff;font-weight:700;text-decoration:none}a:hover{background:#24479f}
    @media(max-width:480px){main{padding:28px 20px}h1{font-size:23px}}
  </style>
</head>
<body><main><div class="code" aria-hidden="true">403</div><p class="eyebrow">Akses ditolak</p><h1>Konten ini tidak tersedia</h1><p>File konfigurasi tidak dapat diakses melalui browser.</p><a href="/">Kembali ke aplikasi</a></main></body>
</html>`

const bffPlugin = {
  name: 'spppapd-bff',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      let pathname
      try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname) } catch {
        res.writeHead(400).end('Invalid path')
        return
      }
      if (/(?:^|\/)\.env(?:\.[^/]+)?(?:\/|$)/i.test(pathname)) {
        res.writeHead(403, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          'X-Content-Type-Options': 'nosniff',
        }).end(forbiddenPage)
        return
      }
      if (pathname === '/unduhan' || pathname.startsWith('/unduhan/')
        || pathname === '/server' || pathname.startsWith('/server/')
        || pathname === '/core/server' || pathname.startsWith('/core/server/')
        || pathname === '/core/middlewares' || pathname.startsWith('/core/middlewares/')) {
        res.writeHead(404, { 'Cache-Control': 'no-store' }).end('Not found')
        return
      }
      // Vite's development CSS HMR injects style elements; production CSP does not.
      res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'")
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
    plugins: [createSourceResolver(projectRoot), buildOutputPlugin(projectRoot), react({ include: /\.(?:jsx|js|tsx|ts)$/ }), bffPlugin],
    publicDir: false,
    oxc: {
      include: /\.(?:js|jsx)$/,
    },
    build: {
      outDir: 'public',
      emptyOutDir: false,
    },
    server: {
      host: true,
      port: 5173,
      hmr: {
        protocol: 'wss',
        host: env.WSS_HOST || '127.0.0.1',
        clientPort: env.WSS_PORT || 80,
      },
      allowedHosts: allowedHosts,
    },
  }
})

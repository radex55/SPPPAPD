import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createBffHandler } from './bff.js'

const root = resolve(fileURLToPath(new URL('../../public/', import.meta.url)))
if (!existsSync(resolve(root, 'index.html'))) {
  console.error('Production build missing. Run npm run build first.')
  process.exit(1)
}
const bff = createBffHandler()
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
}

createServer(async (req, res) => {
  if (await bff(req, res)) return
  const pathname = (() => { try { return decodeURIComponent(new URL(req.url, 'http://frontend.local').pathname) } catch { res.writeHead(400).end('Invalid path'); return null } })()
  if (!pathname) return
  if (pathname === '/unduhan' || pathname.startsWith('/unduhan/')) {
    res.writeHead(404, { 'Cache-Control': 'no-store' }).end('Not found')
    return
  }
  const target = resolve(root, `.${pathname}`)
  if (target !== root && !target.startsWith(`${root}${sep}`)) {
    res.writeHead(400).end('Invalid path')
    return
  }
  const file = existsSync(target) && statSync(target).isFile() ? target : resolve(root, 'index.html')
  const secure = req.socket?.encrypted === true || (process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-proto'] === 'https')
  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(secure ? ['upgrade-insecure-requests'] : []),
  ].join('; ')
  res.writeHead(200, {
    'Content-Type': mime[extname(file)] || 'application/octet-stream',
    'Cache-Control': file.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Content-Security-Policy': csp,
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  })
  createReadStream(file).pipe(res)
}).listen(Number(process.env.PORT || 5173), process.env.HOST || '0.0.0.0', () => {
  console.log(`SPPPAPD frontend ready at http://localhost:${process.env.PORT || 5173}`)
})

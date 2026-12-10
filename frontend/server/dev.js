import { createServer as createHttpServer } from 'node:http'
import { createServer as createViteServer } from 'vite'
import { createBffHandler } from './bff.js'

const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' })
const bff = createBffHandler()
const server = createHttpServer((req, res) => {
  bff(req, res).then((handled) => {
    if (!handled) vite.middlewares(req, res)
  }).catch(() => {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    res.end('Internal server error')
  })
})
const port = Number(process.env.PORT || 5173)
const host = process.env.HOST || '0.0.0.0'
server.listen(port, host, () => console.log(`SPPPAPD frontend ready at http://localhost:${port}`))

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => { await vite.close(); process.exit(0) }))
}

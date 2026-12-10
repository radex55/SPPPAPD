import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { createBffHandler, resetSessionsForTest } from './bff.js'

test('proxy host headers cannot bypass origin validation unless proxy trust is enabled', async () => {
  const previousTrustProxy = process.env.TRUST_PROXY
  const app = createServer((req, res) => createBffHandler()(req, res).catch(() => res.writeHead(500).end()))
  process.env.TRUST_PROXY = '0'
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${app.address().port}`
  try {
    const response = await fetch(`${origin}/api/auth/login`, {
      method: 'POST',
      headers: {
        Origin: 'http://attacker.example',
        'X-Forwarded-Host': 'attacker.example',
        'X-Device-ID': '6ba7b810-9dad-41d1-80b4-00c04fd430c8',
        'Content-Type': 'application/json',
      },
      body: '{}',
    })
    assert.equal(response.status, 403)
    assert.equal((await response.json()).message, 'Permintaan lintas situs ditolak.')
  } finally {
    await new Promise((resolve) => app.close(resolve))
    if (previousTrustProxy === undefined) delete process.env.TRUST_PROXY
    else process.env.TRUST_PROXY = previousTrustProxy
  }
})

test('trusted HTTPS proxy origin is accepted for login requests', async () => {
  const previousTrustProxy = process.env.TRUST_PROXY
  const app = createServer((req, res) => createBffHandler()(req, res).catch(() => res.writeHead(500).end()))
  process.env.TRUST_PROXY = '1'
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${app.address().port}`
  try {
    const response = await fetch(`${origin}/api/auth/login`, {
      method: 'POST',
      headers: {
        Origin: 'https://app.example',
        'X-Forwarded-Host': 'app.example',
        'X-Forwarded-Proto': 'https',
        'X-Device-ID': '6ba7b810-9dad-41d1-80b4-00c04fd430c8',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ device_id: '6ba7b810-9dad-41d1-80b4-00c04fd430c8' }),
    })
    assert.equal(response.status, 403)
    assert.equal((await response.json()).message, 'Sesi keamanan tidak valid. Muat ulang halaman lalu coba kembali.')
  } finally {
    await new Promise((resolve) => app.close(resolve))
    if (previousTrustProxy === undefined) delete process.env.TRUST_PROXY
    else process.env.TRUST_PROXY = previousTrustProxy
  }
})

test('rejects a REST_API URL that points back to the frontend BFF', async () => {
  const previous = { REST_API: process.env.REST_API, TOKEN_TENANT: process.env.TOKEN_TENANT }
  const bff = createBffHandler()
  const app = createServer((req, res) => {
    bff(req, res).then((handled) => { if (!handled) res.writeHead(404).end('Not found') }).catch(() => res.writeHead(500).end())
  })
  resetSessionsForTest()
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${app.address().port}`
  process.env.REST_API = origin
  process.env.TOKEN_TENANT = 'mock-tenant-token'
  const deviceId = '6ba7b810-9dad-41d1-80b4-00c04fd430c8'
  try {
    const sessionResponse = await fetch(`${origin}/api/session`)
    const session = await sessionResponse.json()
    const csrfCookie = sessionResponse.headers.getSetCookie().find((value) => value.startsWith('spppapd.csrf=')).split(';')[0]
    const response = await fetch(`${origin}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: csrfCookie, 'X-CSRF-Token': session.csrf, 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'op', password: 'password', device_id: deviceId }),
    })
    const payload = await response.json()
    assert.equal(response.status, 503)
    assert.match(payload.message, /REST_API.*frontend BFF/i)
  } finally {
    await new Promise((resolve) => app.close(resolve))
    resetSessionsForTest()
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
test('missing BFF settings identify names only and log no secret values', async () => {
  const previous = { REST_API: process.env.REST_API, TOKEN_TENANT: process.env.TOKEN_TENANT, TENANT_TOKEN: process.env.TENANT_TOKEN }
  const oldConsoleError = console.error
  const logs = []
  const app = createServer((req, res) => createBffHandler()(req, res).catch(() => res.writeHead(500).end()))
  delete process.env.REST_API
  delete process.env.TOKEN_TENANT
  delete process.env.TENANT_TOKEN
  console.error = (...args) => logs.push(args.join(' '))
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${app.address().port}`
  const deviceId = '6ba7b810-9dad-41d1-80b4-00c04fd430c8'
  try {
    const sessionResponse = await fetch(`${origin}/api/session`, { headers: { 'X-Device-ID': deviceId } })
    const session = await sessionResponse.json()
    const csrfCookie = sessionResponse.headers.getSetCookie().find((value) => value.startsWith('spppapd.csrf=')).split(';')[0]
    const response = await fetch(`${origin}/api/auth/login`, {
      method: 'POST',
      headers: { Origin: origin, Cookie: csrfCookie, 'X-CSRF-Token': session.csrf, 'X-Device-ID': deviceId, 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'op', password: 'password', device_id: deviceId }),
    })
    const payload = await response.json()
    assert.equal(response.status, 503)
    assert.match(payload.message, /REST_API/)
    assert.match(payload.message, /TOKEN_TENANT/)
    assert.match(logs.join(' '), /REST_API/)
    assert.match(logs.join(' '), /TOKEN_TENANT/)
    assert.equal(logs.join(' ').includes('password'), false)
  } finally {
    await new Promise((resolve) => app.close(resolve))
    console.error = oldConsoleError
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})

const json = (res, status, body) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(body)) }

test('BFF keeps API credentials server-side across login, API use, and logout', async () => {
  const before = { REST_API: process.env.REST_API, TOKEN_TENANT: process.env.TOKEN_TENANT }
  let receivedAuth = ''
  let receivedTenant = ''
  let loginRoles = ['operator']
  const backend = createServer((req, res) => {
    receivedAuth = req.headers.authorization || ''
    receivedTenant = req.headers['x-tenant-token'] || ''
    if (req.url === '/api/login') return json(res, 200, { message: 'Login berhasil.', data: { access_token: 'mock-user-token', user: { id: 1, nama: 'Operator', username: 'op', roles: loginRoles } } })
    if (req.url === '/api/me') return json(res, 200, { data: { id: 1, nama: 'Operator', username: 'op', roles: ['operator'] } })
    if (req.url === '/api/logout') return json(res, 200, { message: 'Logout berhasil.' })
    if (req.url === '/api/permintaan') return json(res, 201, { message: 'Draft berhasil dibuat.', data: { id: 9 } })
    return json(res, 404, { message: 'Not found' })
  })
  await new Promise((resolve) => backend.listen(0, '127.0.0.1', resolve))
  process.env.REST_API = `http://127.0.0.1:${backend.address().port}`
  process.env.TOKEN_TENANT = 'mock-tenant-token'
  resetSessionsForTest()
  const app = createServer((req, res) => createBffHandler()(req, res).catch(() => res.writeHead(500).end()))
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve))
  const origin = `http://127.0.0.1:${app.address().port}`
  const call = (path, options = {}) => {
    const headers = { ...(options.headers || {}), Origin: origin }
    if (!headers['X-Device-ID']) headers['X-Device-ID'] = '6ba7b810-9dad-41d1-80b4-00c04fd430c8'
    return fetch(`${origin}${path}`, { ...options, headers })
  }
  try {
    const sessionResponse = await call('/api/session')
    const session = await sessionResponse.json()
    const csrfCookie = sessionResponse.headers.getSetCookie().find((value) => value.startsWith('spppapd.csrf='))
    const csrfCookieValue = csrfCookie.split(';')[0]
    assert.ok(session.csrf)
    assert.equal(session.authenticated, false)
    assert.equal(await call('/api/auth/me').then((r) => r.status), 401)
    assert.equal(await call('/api/permintaan').then((r) => r.status), 401)
    assert.equal(await fetch(`${origin}/api/permintaan`, { headers: { Origin: origin } }).then((r) => r.status), 400)
    const loginResponse = await call('/api/auth/login', { method: 'POST', headers: { Cookie: csrfCookieValue, 'X-CSRF-Token': session.csrf, 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'op', password: 'password', device_id: '6ba7b810-9dad-41d1-80b4-00c04fd430c8' }) })
    const login = await loginResponse.json()
    assert.equal(login.user.username, 'op')
    assert.equal(JSON.stringify(login).includes('mock-user-token'), false)
    const cookies = loginResponse.headers.getSetCookie()
    const sid = cookies.find((value) => value.startsWith('spppapd.sid='))
    const csrf = cookies.find((value) => value.startsWith('spppapd.csrf='))
    assert.match(sid, /HttpOnly/)
    assert.match(sid, /SameSite=Lax/)
    const cookieHeader = `${sid.split(';')[0]}; ${csrf.split(';')[0]}`
    const unauthenticatedPost = await call('/api/permintaan', { method: 'POST', headers: { Cookie: cookieHeader, 'Content-Type': 'application/json' }, body: JSON.stringify({ judul: 'Draft' }) })
    assert.equal(unauthenticatedPost.status, 403)
    assert.equal(await call('/api/permintaan', { method: 'POST', headers: { Cookie: cookieHeader, 'X-CSRF-Token': login.csrf, 'Content-Type': 'application/json' }, body: JSON.stringify({ judul: 'Draft' }) }).then((r) => r.status), 201)
    assert.equal(receivedAuth, 'Bearer mock-user-token')
    assert.equal(receivedTenant, 'mock-tenant-token')
    assert.equal(await call('/api/users?search=op', { headers: { Cookie: cookieHeader } }).then((r) => r.status), 404)
    const logoutWithoutCsrf = await call('/api/auth/logout', { method: 'POST', headers: { Cookie: cookieHeader } })
    assert.equal(logoutWithoutCsrf.status, 403)
    const logoutWithCsrf = await call('/api/auth/logout', { method: 'POST', headers: { Cookie: cookieHeader, 'X-CSRF-Token': login.csrf } })
    assert.equal(logoutWithCsrf.status, 200)
    assert.equal(await call('/api/auth/me', { headers: { Cookie: cookieHeader } }).then((r) => r.status), 401)

    loginRoles = ['god']
    const freshSession = await call('/api/session')
    const fresh = await freshSession.json()
    const freshCsrf = freshSession.headers.getSetCookie().find((value) => value.startsWith('spppapd.csrf=')).split(';')[0]
    const godLogin = await call('/api/auth/login', { method: 'POST', headers: { Cookie: freshCsrf, 'X-CSRF-Token': fresh.csrf, 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'god', password: 'unused', device_id: '6ba7b810-9dad-41d1-80b4-00c04fd430c8' }) })
    assert.equal(godLogin.status, 403)
    assert.equal(JSON.stringify(await godLogin.json()).includes('mock-user-token'), false)
  } finally {
    await new Promise((resolve) => app.close(resolve))
    await new Promise((resolve) => backend.close(resolve))
    resetSessionsForTest()
    if (before.REST_API === undefined) delete process.env.REST_API; else process.env.REST_API = before.REST_API
    if (before.TOKEN_TENANT === undefined) delete process.env.TOKEN_TENANT; else process.env.TOKEN_TENANT = before.TOKEN_TENANT
  }
})

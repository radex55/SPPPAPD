import test from 'node:test'
import assert from 'node:assert/strict'
import { APIError, api, setCsrfToken } from './api.js'

test('API client only uses same-origin and attaches in-memory CSRF for mutation', async () => {
  const originalFetch = globalThis.fetch
  let captured
  setCsrfToken('csrf-in-memory')
  globalThis.fetch = async (url, options) => {
    captured = { url, options }
    return new Response(JSON.stringify({ message: 'Tersimpan.' }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }
  try {
    await api('/api/permintaan', { method: 'POST', body: { judul: 'Tes' } })
    assert.equal(captured.url, '/api/permintaan')
    assert.equal(captured.options.headers['X-CSRF-Token'], 'csrf-in-memory')
    assert.equal(captured.options.headers.Authorization, undefined)
    assert.equal(captured.options.headers['X-Tenant-Token'], undefined)
    assert.equal(captured.options.credentials, 'same-origin')
  } finally {
    globalThis.fetch = originalFetch
    setCsrfToken('')
  }
})

test('API client retains all 422 field validation messages', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response(JSON.stringify({
    message: 'Validasi gagal.', errors: { judul: ['Wajib diisi.', 'Maksimal 200 karakter.'], deskripsi: ['Wajib diisi.'] },
  }), { status: 422, headers: { 'Content-Type': 'application/json' } })
  try {
    await assert.rejects(api('/api/permintaan'), (error) => {
      assert.ok(error instanceof APIError)
      assert.deepEqual(error.errors.judul, ['Wajib diisi.', 'Maksimal 200 karakter.'])
      assert.deepEqual(error.errors.deskripsi, ['Wajib diisi.'])
      return true
    })
  } finally { globalThis.fetch = originalFetch }
})

test('network errors are normalized without retrying writes', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => { throw new TypeError('offline') }
  try {
    await assert.rejects(api('/api/permintaan', { method: 'POST', body: {} }), /tidak dapat dijangkau/i)
  } finally { globalThis.fetch = originalFetch }
})

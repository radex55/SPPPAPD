import test from 'node:test'
import assert from 'node:assert/strict'
import { isAllowedApiRequest, safePublicError } from './bff.js'

test('only API methods and paths from the REST contract are allowlisted', () => {
  assert.equal(isAllowedApiRequest('GET', '/api/permintaan/4/history'), true)
  assert.equal(isAllowedApiRequest('POST', '/api/permintaan/4/verify'), true)
  assert.equal(isAllowedApiRequest('DELETE', '/api/users/4'), true)
  assert.equal(isAllowedApiRequest('GET', '/api/anything'), false)
  assert.equal(isAllowedApiRequest('POST', '/api/users/4'), false)
  assert.equal(isAllowedApiRequest('POST', '/api/permintaan/4/history'), false)
  assert.equal(isAllowedApiRequest('GET', '/api/permintaan/4/attachments/7/download'), true)
  assert.equal(isAllowedApiRequest('GET', '/api/permintaan/4/attachments/7/download/extra'), false)
})

test('server errors and sensitive backend details are replaced before returning to browser', () => {
  const result = safePublicError(500, {
    message: 'SQLSTATE password=secret /srv/app/vendor/trace',
  })
  assert.equal(result.message, 'Server sedang mengalami gangguan. Silakan coba kembali.')
  assert.deepEqual(result.errors, {})
})

test('422 validation response preserves every safe field message', () => {
  const result = safePublicError(422, {
    message: 'Validasi gagal.',
    errors: { judul: ['Wajib diisi.', 'Maksimal 200 karakter.'], deskripsi: ['Wajib diisi.'] },
  })
  assert.deepEqual(result.errors.judul, ['Wajib diisi.', 'Maksimal 200 karakter.'])
  assert.deepEqual(result.errors.deskripsi, ['Wajib diisi.'])
})

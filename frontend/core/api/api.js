import { getOrCreateDeviceId, isDeviceId } from '@app/helpers/device.js'

let csrfToken = ''
let sessionExpiredHandler = () => {}

export class APIError extends Error {
  constructor(message, { status = 0, errors = {}, sessionExpired = false, retryAfter = null } = {}) {
    super(message)
    this.name = 'APIError'
    this.status = status
    this.errors = errors
    this.sessionExpired = sessionExpired
    this.retryAfter = retryAfter
  }
}

export function getLoginErrorDisplay(error) {
  const errors = error?.errors && typeof error.errors === 'object' ? error.errors : {}
  const messageFor = (field) => {
    const messages = Array.isArray(errors[field]) ? errors[field] : errors[field] ? [errors[field]] : []
    return messages.filter((message) => typeof message === 'string').join(' ')
  }
  const username = messageFor('username')
  const password = messageFor('password')
  const otherErrors = Object.fromEntries(Object.entries(errors).filter(([field]) => !['username', 'password'].includes(field)))
  const hasFieldErrors = Boolean(username || password)
  const summary = error && (!hasFieldErrors || Object.keys(otherErrors).length)
    ? { message: error.message, errors: otherErrors }
    : null
  return { username, password, summary }
}

export function setCsrfToken(token) {
  csrfToken = typeof token === 'string' ? token : ''
}

export function setSessionExpiredHandler(handler) {
  sessionExpiredHandler = typeof handler === 'function' ? handler : () => {}
}

export async function api(path, { method = 'GET', body, headers = {}, signal, responseType = 'json' } = {}) {
  const requestMethod = method.toUpperCase()
  const requestHeaders = { Accept: 'application/json', ...headers }
  try {
    const deviceId = getOrCreateDeviceId()
    if (isDeviceId(deviceId)) requestHeaders['X-Device-ID'] = deviceId
  } catch {
    // ignore missing storage during offline/testing
  }
  let requestBody = body
  if (body !== undefined && body !== null && !(body instanceof FormData) && typeof body !== 'string') {
    requestHeaders['Content-Type'] = 'application/json'
    requestBody = JSON.stringify(body)
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(requestMethod) && csrfToken) {
    requestHeaders['X-CSRF-Token'] = csrfToken
  }

  let response
  try {
    response = await fetch(path, {
      method: requestMethod,
      headers: requestHeaders,
      body: requestBody,
      signal,
      credentials: 'same-origin',
      cache: 'no-store',
    })
  } catch {
    throw new APIError('Server tidak dapat dijangkau. Periksa koneksi lalu coba kembali.')
  }

  if (responseType === 'blob' && response.ok) return response.blob()
  let payload = {}
  try {
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('json')) payload = await response.json()
    else if (!response.ok) payload = { message: await response.text() }
  } catch {
    payload = {}
  }

  if (!response.ok) {
    const message = typeof payload.message === 'string' && payload.message
      ? payload.message
      : response.status === 401
        ? 'Sesi telah berakhir. Silakan masuk kembali.'
        : response.status === 403
          ? 'Anda tidak memiliki izin untuk melakukan tindakan ini.'
          : response.status === 404
            ? 'Data atau halaman tidak ditemukan.'
            : response.status === 422
              ? 'Periksa kembali data yang dimasukkan.'
              : response.status === 429
                ? 'Terlalu banyak permintaan. Silakan coba kembali nanti.'
                : response.status >= 500
                  ? 'Server sedang mengalami gangguan. Silakan coba kembali.'
                  : 'Permintaan tidak dapat diproses.'
    const error = new APIError(message, {
      status: response.status,
      errors: payload.errors && typeof payload.errors === 'object' ? payload.errors : {},
      sessionExpired: payload.sessionExpired === true,
      retryAfter: response.headers.get('retry-after'),
    })
    if (error.sessionExpired) {
      setCsrfToken('')
      sessionExpiredHandler()
    }
    throw error
  }
  return payload
}

const DEVICE_KEY = 'spppapd_device_id'
const UUID_V4 = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i

function randomUuid(cryptoApi) {
  if (typeof cryptoApi?.randomUUID === 'function') return cryptoApi.randomUUID()
  if (typeof cryptoApi?.getRandomValues !== 'function') {
    throw new Error('Browser tidak mendukung generator UUID yang aman.')
  }
  const bytes = cryptoApi.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

export function getOrCreateDeviceId(storage, cryptoApi = globalThis.crypto) {
  let target = storage
  if (target === undefined) {
    try { target = globalThis.localStorage } catch {
      throw new Error('Penyimpanan perangkat tidak tersedia. Aktifkan penyimpanan browser untuk melanjutkan.')
    }
  }
  if (!target || typeof target.getItem !== 'function' || typeof target.setItem !== 'function') {
    throw new Error('Penyimpanan perangkat tidak tersedia. Aktifkan penyimpanan browser untuk melanjutkan.')
  }

  let existing
  try { existing = target.getItem(DEVICE_KEY) } catch {
    throw new Error('Penyimpanan perangkat diblokir. Izinkan penyimpanan browser untuk melanjutkan.')
  }
  if (typeof existing === 'string' && UUID_V4.test(existing)) return existing

  const created = randomUuid(cryptoApi)
  if (!UUID_V4.test(created)) throw new Error('Generator browser mengembalikan UUID yang tidak valid.')
  try { target.setItem(DEVICE_KEY, created) } catch {
    throw new Error('UUID perangkat tidak dapat disimpan. Izinkan penyimpanan browser untuk melanjutkan.')
  }
  return created
}

export function getDeviceName(userAgent = globalThis.navigator?.userAgent || '') {
  if (/Edg\//i.test(userAgent)) return 'Microsoft Edge'
  if (/OPR\//i.test(userAgent)) return 'Opera'
  if (/Firefox\//i.test(userAgent)) return 'Mozilla'
  if (/Chrome\//i.test(userAgent) || /CriOS\//i.test(userAgent)) return 'Chrome'
  if (/Safari\//i.test(userAgent)) return 'Safari'
  return 'Browser'
}

export function isDeviceId(value) {
  return typeof value === 'string' && UUID_V4.test(value)
}

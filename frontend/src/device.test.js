import test from 'node:test'
import assert from 'node:assert/strict'
import { getOrCreateDeviceId, getDeviceName } from './device.js'

function storage(seed = {}) {
  const values = new Map(Object.entries(seed))
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value), values }
}
const fixedCrypto = { randomUUID: () => '6ba7b810-9dad-41d1-80b4-00c04fd430c8' }

test('device name contains a concise browser label, not the full user-agent string', () => {
  assert.equal(getDeviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36'), 'Chrome')
  assert.equal(getDeviceName('Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0'), 'Mozilla')
  assert.equal(getDeviceName('Mozilla/5.0 (Macintosh; Intel Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15'), 'Safari')
})
test('device UUID persists and is reused across initialization', () => {
  const local = storage()
  const first = getOrCreateDeviceId(local, fixedCrypto)
  const second = getOrCreateDeviceId(local, fixedCrypto)
  assert.equal(first, '6ba7b810-9dad-41d1-80b4-00c04fd430c8')
  assert.equal(second, first)
  assert.equal(local.values.get('spppapd_device_id'), first)
})

test('invalid stored UUID is replaced with a validated UUID', () => {
  const local = storage({ spppapd_device_id: 'not-a-uuid' })
  assert.equal(getOrCreateDeviceId(local, fixedCrypto), '6ba7b810-9dad-41d1-80b4-00c04fd430c8')
})

test('device UUID fallback uses Web Crypto when randomUUID is unavailable', () => {
  const local = storage()
  const bytesCrypto = { getRandomValues: (bytes) => { bytes.fill(1); return bytes } }
  const id = getOrCreateDeviceId(local, bytesCrypto)
  assert.match(id, /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i)
})

test('unavailable storage fails explicitly instead of making a new id each time', () => {
  const blocked = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('blocked') } }
  assert.throws(() => getOrCreateDeviceId(blocked, fixedCrypto), /penyimpanan perangkat/i)
})

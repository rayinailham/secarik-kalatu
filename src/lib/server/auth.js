import { createHash, createHmac, scryptSync, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'kalatu_admin'
export const SESSION_SECONDS = 12 * 60 * 60

/** @param {string} left @param {string} right */
export function equalText(left, right) {
  const digest = (/** @type {string} */ text) => createHash('sha256').update(text).digest()
  return timingSafeEqual(digest(left), digest(right))
}

/** @param {string} password @param {string} encoded */
export function verifyPassword(password, encoded) {
  const [scheme, salt64, hash64, extra] = encoded.split(':')
  if (scheme !== 'scrypt' || !salt64 || !hash64 || extra !== undefined || password.length > 1024) return false
  const salt = Buffer.from(salt64, 'base64')
  const hash = Buffer.from(hash64, 'base64')
  if (!salt.length || hash.length !== 64) return false
  return timingSafeEqual(scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }), hash)
}

/** @param {string} secret @param {string} payload */
export const signature = (secret, payload) => createHmac('sha256', secret).update(payload).digest('base64url')

/** @param {string} secret */
export function signSession(secret, now = Date.now()) {
  const expiry = Math.floor(now / 1000) + SESSION_SECONDS
  return `${expiry}.${signature(secret, `admin:${expiry}`)}`
}

/** @param {string} secret @param {string | undefined} token */
export function verifySession(secret, token, now = Date.now()) {
  if (!secret || !token || !/^\d{1,12}\.[\w-]{43}$/.test(token)) return false
  const [expiry, mac] = token.split('.')
  return Number(expiry) > Math.floor(now / 1000) && equalText(mac, signature(secret, `admin:${expiry}`))
}

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { scryptSync } from 'node:crypto'
import { equalText, SESSION_SECONDS, signSession, verifyPassword, verifySession } from '../src/lib/server/auth.js'

test('scrypt login verification handles valid, wrong and malformed credentials', () => {
  const salt = Buffer.from('test only, fixed salt')
  const pw = 'test-only password'
  const hash = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 })
  const encoded = `scrypt:${salt.toString('base64')}:${hash.toString('base64')}`
  assert.equal(verifyPassword(pw, encoded), true)
  assert.equal(verifyPassword('wrong', encoded), false)
  assert.equal(verifyPassword(pw, 'scrypt:a:b'), false)
  assert.equal(equalText('Sifa', 'sifa'), false)
})

test('signed sessions reject tampering and expire after twelve hours', () => {
  const secret = 'test session secret'
  const now = 1_800_000_000_000
  const token = signSession(secret, now)
  const [expiry, mac] = token.split('.')
  assert.equal(verifySession(secret, token, now + SESSION_SECONDS * 1000 - 1), true)
  assert.equal(verifySession(secret, token, now + SESSION_SECONDS * 1000), false)
  assert.equal(verifySession(secret, `${Number(expiry) + 1}.${mac}`, now), false)
  assert.equal(verifySession(secret, `${expiry}.x${mac.slice(1)}`, now), false)
  assert.equal(verifySession('wrong', token, now), false)
})

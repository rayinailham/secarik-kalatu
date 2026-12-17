import { test } from 'node:test'
import assert from 'node:assert/strict'
import { rupiah } from '../src/lib/price.js'

test('amounts become rupiah, other text stays', () => {
  assert.equal(rupiah('85000'), 'Rp85.000')
  assert.equal(rupiah('Rp85.000'), 'Rp85.000')
  assert.equal(rupiah('rp 69.000 - 89000'), 'Rp69.000 - Rp89.000')
  assert.equal(rupiah('mulai 1250000'), 'mulai Rp1.250.000')
  assert.equal(rupiah('85.000,00'), 'Rp85.000')
  assert.equal(rupiah(''), '')
  assert.equal(rupiah('Hubungi kami'), 'Hubungi kami')
})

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

test('struck price must be higher than the price', async () => {
  const { lowest, oldPriceTooLow } = await import('../src/lib/price.js')
  assert.equal(lowest('Rp69.000 - Rp89.000'), 69000)
  assert.equal(lowest('Hubungi kami'), null)
  assert.equal(oldPriceTooLow('Rp85.000', 'Rp100.000'), false)
  assert.equal(oldPriceTooLow('Rp85.000', 'Rp85.000'), true)
  assert.equal(oldPriceTooLow('Rp69.000 - Rp89.000', 'Rp60.000 - Rp95.000'), true)
  assert.equal(oldPriceTooLow('', 'Rp100.000'), false)
})

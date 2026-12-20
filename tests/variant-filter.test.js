import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deriveVariantSizes, filterAndSortVariants } from '../src/lib/variant-filter.js'

const variant = (id, name, ...sizes) => ({ id, name, sizes })

test('deriveVariantSizes uses actual variant sizes ordered by product.sizes then natural order', () => {
  const portaVariants = [
    variant('1', 'Mata', 'L'),
    variant('2', 'Rama', 'S', 'M'),
    variant('3', 'Lila', 'S'),
  ]
  assert.deepEqual(deriveVariantSizes(portaVariants, ['S', 'M', 'L']), ['S', 'M', 'L'])
  assert.deepEqual(deriveVariantSizes(portaVariants.slice(1), ['S', 'M', 'L']), ['S', 'M'])

  const pustaVariants = [
    variant('1', 'Mata', '1', '4'),
    variant('2', 'Rama', '2', '3'),
    variant('3', 'Extra', '10'),
  ]
  assert.deepEqual(deriveVariantSizes(pustaVariants, ['1', '2', '3', '4']), ['1', '2', '3', '4', '10'])

  const olalaVariants = [
    variant('1', 'Sea Salt'),
    variant('2', 'Coffee'),
  ]
  assert.deepEqual(deriveVariantSizes(olalaVariants, ['S', 'M', 'L']), [])
})

test('filterAndSortVariants handles all, deterministic A-Z, and exact/multi-size filters without mutating', () => {
  const list = [
    variant('a', 'Zebra', 'M'),
    variant('b', 'apple', 'S', 'M'),
    variant('c', 'Apple', 'L'),
    variant('d', 'Mango', '1'),
    variant('e', 'Berry', '10'),
  ]
  const snapshot = list.map((item) => ({ ...item, sizes: [...item.sizes] }))

  assert.deepEqual(filterAndSortVariants(list).map((v) => v.id), ['a', 'b', 'c', 'd', 'e'])
  assert.deepEqual(filterAndSortVariants(list, { sort: 'az' }).map((v) => v.id), ['b', 'c', 'e', 'd', 'a'])
  assert.deepEqual(filterAndSortVariants(list, { size: 'M' }).map((v) => v.id), ['a', 'b'])
  assert.deepEqual(filterAndSortVariants(list, { size: 'S' }).map((v) => v.id), ['b'])
  assert.deepEqual(filterAndSortVariants(list, { size: '1' }).map((v) => v.id), ['d'])
  assert.deepEqual(filterAndSortVariants(list, { size: 'XL' }), [])
  assert.deepEqual(filterAndSortVariants(list, { name: ' APP ' }).map((v) => v.id), ['b', 'c'])
  assert.deepEqual(filterAndSortVariants(list, { name: 'app', size: 'M', sort: 'az' }).map((v) => v.id), ['b'])
  assert.deepEqual(filterAndSortVariants(list, { size: 'M', sort: 'az' }).map((v) => v.id), ['b', 'a'])
  assert.deepEqual(filterAndSortVariants(list, { name: 'missing' }), [])

  // Original order never mutated
  assert.deepEqual(list, snapshot)
})

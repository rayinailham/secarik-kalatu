import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseChart, sortBySize } from '../src/lib/size-chart.js'

test('size chart keeps free text, trims, drops empty rows', () => {
  const chart = parseChart(JSON.stringify({ columns: [' Size ', 'Ukuran', 'Harga'], rows: [['S', '20 x 15 cm', 'Rp85.000'], ['', '', ''], ['M']] }))
  assert.deepEqual(chart, { columns: ['Size', 'Ukuran', 'Harga'], rows: [['S', '20 x 15 cm', 'Rp85.000'], ['M', '', '']] })
  assert.equal(parseChart(JSON.stringify({ columns: ['Size'], rows: [] })), null)
  assert.deepEqual(parseChart(JSON.stringify({ columns: ['Size\nchart'], rows: [['20 x\n 15 cm']] })), { columns: ['Size chart'], rows: [['20 x 15 cm']] })
})

test('size chart rejects bad shapes and limits', () => {
  assert.throws(() => parseChart('nope'))
  assert.throws(() => parseChart(JSON.stringify({ columns: [], rows: [] })))
  assert.throws(() => parseChart(JSON.stringify({ columns: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], rows: [] })))
  assert.throws(() => parseChart(JSON.stringify({ columns: ['Size', ' '], rows: [] })))
  assert.throws(() => parseChart(JSON.stringify({ columns: ['Size'], rows: [[1]] })))
  assert.throws(() => parseChart(JSON.stringify({ columns: ['Size'], rows: [['x'.repeat(41)]] })))
})

test('variants sort by product size order, then naturally, unsized last', () => {
  const v = (id, ...sizes) => ({ id, sizes })
  assert.deepEqual(sortBySize([v('a', '3'), v('b'), v('c', '1', '4'), v('d', '2')], ['1', '2', '3', '4']), ['c', 'd', 'a', 'b'])
  assert.deepEqual(sortBySize([v('a', '10'), v('b', '2'), v('c', 'M')], []), ['b', 'a', 'c'])
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { splitNotes } from '../src/lib/description.js'

test('splits numbered notes after Catatan:', () => {
  assert.deepEqual(splitNotes('Kantung buku. Catatan: 1. Warna mirip. 2. Kirim Selasa. 3. Kemasan daur ulang.'), {
    body: 'Kantung buku.', notes: ['Warna mirip.', 'Kirim Selasa.', 'Kemasan daur ulang.'],
  })
})

test('keeps descriptions without notes whole', () => {
  assert.deepEqual(splitNotes('Tas lipat 2 ukuran.'), { body: 'Tas lipat 2 ukuran.', notes: [] })
  assert.deepEqual(splitNotes(null), { body: '', notes: [] })
})

test('unnumbered notes stay one item', () => {
  assert.deepEqual(splitNotes('Tas. catatan: dikirim tiap Jumat.').notes, ['dikirim tiap Jumat.'])
})

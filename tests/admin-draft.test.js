import { test } from 'node:test'
import assert from 'node:assert/strict'
import { catalogList, faqList, faqMediaList, idList, photoList, sizeList, sortChanges, variantList } from '../src/lib/admin-draft.js'

const a = '00000000-0000-4000-8000-00000000000a'
const b = '00000000-0000-4000-8000-00000000000b'

test('id lists accept unique uuids only', () => {
  assert.deepEqual(idList([a, b], 'x'), [a, b])
  assert.throws(() => idList([a, a], 'x'))
  assert.throws(() => idList(['1; drop table'], 'x'))
  assert.throws(() => idList('nope', 'x'))
})

test('variants validate name, sizes and status; null id means new', () => {
  assert.deepEqual(variantList([{ id: a, name: ' Mata ', sizes: '1, 2, 1', status: 'booked' }, { id: b, name: 'Baru', sizes: '', status: 'available', ticket: 't.x' }]), [
    { id: a, name: 'Mata', sizes: ['1', '2'], status: 'booked', ticket: null },
    { id: b, name: 'Baru', sizes: [], status: 'available', ticket: 't.x' },
  ])
  assert.throws(() => variantList([{ id: a, name: '', sizes: '', status: 'available' }]), /Nama varian 1 wajib/)
  assert.throws(() => variantList([{ id: null, name: 'x', sizes: '', status: 'available' }]))
  assert.throws(() => variantList([{ id: a, name: 'x', sizes: '', status: 'lost' }]))
  assert.throws(() => variantList([{ id: a, name: 'x', sizes: '', status: 'sold' }, { id: a, name: 'y', sizes: '', status: 'sold' }]))
})

test('photos are saved ids or new tickets, never both', () => {
  assert.deepEqual(photoList([{ id: a }, { ticket: 't.x' }]), [{ id: a, ticket: null }, { id: null, ticket: 't.x' }])
  assert.throws(() => photoList([{ id: a, ticket: 't.x' }]))
  assert.throws(() => photoList([{}]))
})

test('faq and catalog drafts', () => {
  assert.deepEqual(faqList([{ id: null, title: ' Q ', body: 'A' }]), [{ id: null, title: 'Q', body: 'A' }])
  assert.deepEqual(
    faqList([{ id: a, title: ' How To Order ', body: 'Steps', media: [{ id: b, ticket: 't.x', caption: ' Video ' }] }]),
    [{ id: a, title: 'How To Order', body: 'Steps', media: [{ id: b, ticket: 't.x', path: null, caption: 'Video' }] }]
  )
  assert.throws(() => faqMediaList([{ id: b, ticket: 't.x', path: `guide/${b}.webp` }]))
  assert.throws(() => faqMediaList([{ id: b, path: 'https://evil.example/a.mp4' }]))
  assert.throws(() => faqMediaList([{ id: b, ticket: 't.x', caption: 'x'.repeat(241) }]))
  assert.throws(() => faqList([{ id: null, title: 'Q', body: ' ' }]), /Jawaban 1/)
  assert.deepEqual(catalogList([{ id: a, published: true, highlight: false }]), [{ id: a, published: true, highlight: false }])
  assert.throws(() => catalogList([{ id: a, published: 'yes', highlight: false }]))
})

test('sizes and sort changes', () => {
  assert.throws(() => sizeList('x'.repeat(17)))
  assert.deepEqual(sortChanges([b, a], [{ id: a, sort: 1024 }, { id: b, sort: 2048 }]), [{ id: b, sort: 1024 }, { id: a, sort: 2048 }])
  assert.deepEqual(sortChanges([a, b], [{ id: a, sort: 1024 }, { id: b, sort: 2048 }]), [])
})

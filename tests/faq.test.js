import { test } from 'node:test'
import assert from 'node:assert/strict'
import { faqBlocks, faqHref, faqInline, faqPlainSummary, isHowToOrderTitle, splitHowToOrderFaq } from '../src/lib/faq.js'

test('FAQ preserves list structure and permits only supported link types', () => {
  assert.deepEqual(faqBlocks('1. Satu\n2. Dua\n\n### Info\n- Tiga').map(({ type }) => type), ['ol', 'h3', 'ul'])
  assert.deepEqual(faqInline('[katalog](#catalog)'), [{ type: 'link', text: 'katalog', href: '#catalog' }])
  assert.deepEqual(faqInline('[katalog](/#catalog)'), [{ type: 'link', text: 'katalog', href: '/#catalog' }])
  assert.equal(faqInline('[click](javascript:alert)')[0].type, 'text')
  assert.equal(faqInline('[click](//example.com)')[0].type, 'text')
  assert.equal(faqInline('[admin](/admin)')[0].type, 'text')
})

test('How To Order matching is case/space insensitive and splits without mutating', () => {
  assert.equal(isHowToOrderTitle('  how   to   order ? '), true)
  assert.equal(isHowToOrderTitle('Cara Pemesanan'), true)
  assert.equal(isHowToOrderTitle('Stock Availability'), false)

  const entries = [
    { id: '1', title: 'Stock Availability', body: 'Limited.' },
    { id: '2', title: '  How   To Order ', body: '1. Cek [katalog](#catalog)' },
    { id: '3', title: 'Packaging', body: 'Recycled.' },
  ]
  const snapshot = entries.map((e) => ({ ...e }))
  const { guide, remaining } = splitHowToOrderFaq(entries)
  assert.equal(guide?.id, '2')
  assert.deepEqual(remaining.map((e) => e.id), ['1', '3'])
  assert.deepEqual(entries, snapshot)

  const missing = splitHowToOrderFaq([{ id: '1', title: 'Packaging', body: 'Recycled.' }])
  assert.equal(missing.guide, null)
  assert.deepEqual(missing.remaining.map((e) => e.id), ['1'])
})

test('FAQ local anchors resolve to home on dedicated guide route while preserving inline preview', () => {
  assert.equal(faqHref('#catalog', '/'), '/#catalog')
  assert.equal(faqHref('/#catalog', '/'), '/#catalog')
  assert.equal(faqHref('#catalog', ''), '#catalog')
  assert.equal(faqHref('https://wa.me/628123', '/'), 'https://wa.me/628123')
  assert.equal(faqHref('mailto:hi@example.com', '/'), 'mailto:hi@example.com')
  assert.equal(faqPlainSummary('1. Cek [katalog](#catalog) **Kalatu**.\n### Note\n- Ready'), '1. Cek katalog Kalatu. Note - Ready')
})

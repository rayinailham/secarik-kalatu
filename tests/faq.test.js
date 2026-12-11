import { test } from 'node:test'
import assert from 'node:assert/strict'
import { faqBlocks, faqInline } from '../src/lib/faq.js'

test('FAQ preserves list structure and permits only supported link types', () => {
  assert.deepEqual(faqBlocks('1. Satu\n2. Dua\n\n### Info\n- Tiga').map(({ type }) => type), ['ol', 'h3', 'ul'])
  assert.deepEqual(faqInline('[katalog](#catalog)'), [{ type: 'link', text: 'katalog', href: '#catalog' }])
  assert.equal(faqInline('[click](javascript:alert)')[0].type, 'text')
  assert.equal(faqInline('[click](//example.com)')[0].type, 'text')
})

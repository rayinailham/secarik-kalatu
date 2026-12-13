import { test } from 'node:test'
import assert from 'node:assert/strict'
import { slugify } from '../src/lib/slug.js'

test('slugify keeps only the characters product URLs accept', () => {
  assert.equal(slugify('Pusta Book Sleeve'), 'pusta-book-sleeve')
  assert.equal(slugify('  Café & Crème — Mini!  '), 'cafe-creme-mini')
  assert.equal(slugify(''), '')
  assert.match(slugify('a'.repeat(120)), /^a{80}$/)
})

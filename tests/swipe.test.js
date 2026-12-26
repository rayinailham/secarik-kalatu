import test from 'node:test'
import assert from 'node:assert/strict'
import { swipeStep } from '../src/lib/swipe.js'

test('left swipe goes to the next photo, right swipe to the previous', () => {
  assert.equal(swipeStep(-80, 5), 1)
  assert.equal(swipeStep(80, -5), -1)
})

test('short or mostly vertical drags are not swipes', () => {
  assert.equal(swipeStep(-20, 0), 0)
  assert.equal(swipeStep(-60, 90), 0)
})

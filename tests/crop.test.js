import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cropView } from '../src/lib/crop.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} ≈ ${b}`)

test('crop starts centred and covers the 3:4 frame', () => {
  const view = cropView(4000, 3000, 300, 400, 1, 0, 0)
  near(view.sh, 3000)
  near(view.sw, 2250)
  near(view.sx, 875)
  near(view.sy, 0)
})

test('crop pan is clamped to the image edge and zoom narrows the source', () => {
  const left = cropView(4000, 3000, 300, 400, 1, 99999, 0)
  near(left.sx, 0)
  const right = cropView(4000, 3000, 300, 400, 1, -99999, 99999)
  near(right.sx + right.sw, 4000)
  near(right.sy, 0)
  const zoomed = cropView(4000, 3000, 300, 400, 2, 0, 0)
  near(zoomed.sw, 1125)
  near(zoomed.sx, 4000 / 2 - 1125 / 2)
})

/**
 * Turns a finished touch drag into a photo step: 1 = next, -1 = previous, 0 = not a swipe
 * (too short, or more vertical than horizontal, so page scrolling still wins).
 * @param {number} dx
 * @param {number} dy
 * @param {number} [min]
 */
export function swipeStep(dx, dy, min = 40) {
  if (Math.abs(dx) < min || Math.abs(dx) <= Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}

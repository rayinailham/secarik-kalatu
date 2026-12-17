// Crop frame math: an image of size (iw, ih) shown behind a frame (fw, fh) at `zoom` × cover scale,
// moved by (x, y) CSS px from centred. Everything is clamped so the frame is always covered.

/** @param {number} iw @param {number} ih @param {number} fw @param {number} fh @param {number} zoom @param {number} x @param {number} y */
export function cropView(iw, ih, fw, fh, zoom, x, y) {
  const scale = Math.max(fw / iw, fh / ih) * Math.max(1, zoom)
  const maxX = (iw * scale - fw) / 2
  const maxY = (ih * scale - fh) / 2
  const clampedX = Math.min(maxX, Math.max(-maxX, x))
  const clampedY = Math.min(maxY, Math.max(-maxY, y))
  return {
    scale, x: clampedX, y: clampedY,
    // source rectangle in image pixels
    sx: (iw * scale - fw) / 2 / scale - clampedX / scale,
    sy: (ih * scale - fh) / 2 / scale - clampedY / scale,
    sw: fw / scale,
    sh: fh / scale,
  }
}

/**
 * Derives available filter sizes from the actual variants present on a product,
 * ordered by `productSizes` first and then natural order for any extra sizes.
 * Returns an empty array when no variant carries a size.
 * @param {{ sizes: string[] }[]} variants
 * @param {string[]} [productSizes]
 * @returns {string[]}
 */
export function deriveVariantSizes(variants, productSizes = []) {
  const seen = new Set()
  for (const variant of variants) {
    for (const raw of variant.sizes ?? []) {
      const size = typeof raw === 'string' ? raw.trim() : ''
      if (size) seen.add(size)
    }
  }
  if (!seen.size) return []

  /** @type {Map<string, number>} */
  const order = new Map()
  productSizes.forEach((raw, index) => {
    const size = typeof raw === 'string' ? raw.trim() : ''
    if (size && !order.has(size)) order.set(size, index)
  })

  return [...seen].sort((a, b) => {
    const ia = order.get(a) ?? Infinity
    const ib = order.get(b) ?? Infinity
    if (ia !== ib) return ia - ib
    return a.localeCompare(b, 'id', { numeric: true, sensitivity: 'base' }) || a.localeCompare(b)
  })
}

/**
 * Filters and sorts variants without mutating the input array.
 * Mode `'all'` preserves admin order; `'az'` sorts alphabetically by name with
 * a stable deterministic tie-breaker; `'size:<value>'` keeps exact size matches
 * (including multi-size variants) in admin order.
 * @template {{ name: string; sizes: string[] }} T
 * @param {readonly T[]} variants
 * @param {string} [mode]
 * @returns {T[]}
 */
export function filterAndSortVariants(variants, mode = 'all') {
  if (mode === 'all') return [...variants]
  if (mode === 'az') {
    return variants
      .map((variant, index) => ({ variant, index }))
      .sort((a, b) =>
        a.variant.name.localeCompare(b.variant.name, 'id', { numeric: true, sensitivity: 'base' }) ||
        a.variant.name.localeCompare(b.variant.name, 'id') ||
        a.index - b.index
      )
      .map(({ variant }) => variant)
  }
  if (mode.startsWith('size:')) {
    const target = mode.slice(5)
    return variants.filter((variant) =>
      (variant.sizes ?? []).some((size) => size.trim() === target)
    )
  }
  return [...variants]
}

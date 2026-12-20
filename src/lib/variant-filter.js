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
 * Name and size filters combine; alphabetical sorting is independent.
 * @template {{ name: string; sizes: string[] }} T
 * @param {readonly T[]} variants
 * @param {{ name?: string, size?: string, sort?: string }} [options]
 * @returns {T[]}
 */
export function filterAndSortVariants(variants, { name = '', size = '', sort = 'default' } = {}) {
  const query = name.trim().toLocaleLowerCase('id')
  const filtered = variants.filter((variant) =>
    variant.name.toLocaleLowerCase('id').includes(query) &&
    (!size || (variant.sizes ?? []).some((value) => value.trim() === size))
  )
  if (sort === 'az') {
    filtered.sort((a, b) =>
      a.name.localeCompare(b.name, 'id', { numeric: true, sensitivity: 'base' }) ||
      a.name.localeCompare(b.name, 'id')
    )
  }
  return filtered
}

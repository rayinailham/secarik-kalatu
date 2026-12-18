// Size chart stored on products.size_chart: { columns: string[], rows: string[][] }, every cell free text.
export const chartColumns = ['Size', 'Product Size (up to)', 'Book Fit']
export const chartLimits = { columns: 6, rows: 30, cell: 40 }

/**
 * Validates untrusted chart JSON from the admin form. Returns null when there are no rows.
 * @param {unknown} raw
 * @returns {{ columns: string[], rows: string[][] } | null}
 */
export function parseChart(raw) {
  let value
  try { value = JSON.parse(String(raw ?? '')) } catch { throw new Error('Size chart tidak terbaca. Muat ulang halaman.') }
  const { columns, rows } = value ?? {}
  const isText = (/** @type {unknown} */ cell) => typeof cell === 'string'
  if (!Array.isArray(columns) || !Array.isArray(rows) || !columns.every(isText) || !rows.every((row) => Array.isArray(row) && row.every(isText))) {
    throw new Error('Size chart tidak terbaca. Muat ulang halaman.')
  }
  const titles = columns.map((title) => title.replace(/\s+/g, ' ').trim())
  if (titles.length < 1 || titles.length > chartLimits.columns) throw new Error(`Size chart punya 1 sampai ${chartLimits.columns} kolom.`)
  if (rows.length > chartLimits.rows) throw new Error(`Size chart maksimal ${chartLimits.rows} baris.`)
  if (titles.some((title) => !title)) throw new Error('Setiap kolom perlu judul.')
  const cells = rows.map((row) => titles.map((_, index) => (row[index] ?? '').replace(/\s+/g, ' ').trim()))
  if ([...titles, ...cells.flat()].some((cell) => cell.length > chartLimits.cell)) {
    throw new Error(`Isi tiap sel maksimal ${chartLimits.cell} karakter.`)
  }
  const filled = cells.filter((row) => row.some(Boolean))
  return filled.length ? { columns: titles, rows: filled } : null
}

/**
 * Variant ids ordered by their first size: by the product's own size list when it names the size,
 * otherwise in natural order ("2" before "10", "S" before "XL" is not guessed). Unsized variants go last.
 * @param {{ id: string, sizes: string[] }[]} variants @param {string[]} productSizes
 */
export function sortBySize(variants, productSizes) {
  const rank = (/** @type {string[]} */ sizes) => {
    const ranks = sizes.map((size) => productSizes.indexOf(size)).filter((index) => index >= 0)
    return ranks.length ? Math.min(...ranks) : Infinity
  }
  const first = (/** @type {string[]} */ sizes) => [...sizes].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }))[0]
  return variants
    .map((variant, index) => ({ variant, index, rank: rank(variant.sizes), size: first(variant.sizes) }))
    .sort((a, b) => a.rank - b.rank ||
      (a.size === undefined ? 1 : 0) - (b.size === undefined ? 1 : 0) ||
      (a.size && b.size ? a.size.localeCompare(b.size, 'id', { numeric: true }) : 0) ||
      a.index - b.index)
    .map(({ variant }) => variant.id)
}

import { error, isHttpError } from '@sveltejs/kit'
import { EMAIL, SOCIALS, WA_NUMBER } from '$lib/data/contact'
import { checked, database, photoUrl } from './db'

const fallback = {
  whatsapp: WA_NUMBER,
  wa_template: 'hai kak! aku tertarik dengan {product} varian {variant}, masih available kah? thank you!',
  email: EMAIL,
  instagram: SOCIALS.find((social) => social.id === 'instagram')?.href ?? '',
  tiktok: SOCIALS.find((social) => social.id === 'tiktok')?.href ?? '',
}

export async function loadSettings(db = database()) {
  const rows = checked(await db.from('settings').select('key, value'))
  return /** @type {import('$lib/contact').Settings} */ ({ ...fallback, ...Object.fromEntries(rows.map(({ key, value }) => [key, value])) })
}

/** @param {string} [slug] */
export async function loadProducts(slug) {
  let query = database().from('products')
    .select('slug, name, type, desc_id, bullets, sizes, highlight, product_photos(id, path, thumb_path, width, height), variants(id, name, sizes, photo_path, thumb_path, status), size_chart_rows(id, size, product_size, book_fit)')
    .eq('published', true)
    .order('sort').order('id')
  for (const table of ['product_photos', 'variants', 'size_chart_rows']) {
    query = query.order('sort', { referencedTable: table }).order('id', { referencedTable: table })
  }
  if (slug !== undefined) query = query.eq('slug', slug)
  return checked(await query).map((row) => ({
    slug: row.slug, name: row.name, type: row.type, descId: row.desc_id,
    bullets: /** @type {string[]} */ (row.bullets), sizes: /** @type {string[]} */ (row.sizes),
    highlight: /** @type {boolean} */ (row.highlight),
    photos: row.product_photos.map(({ path }) => photoUrl(path) ?? ''),
    thumbnails: row.product_photos.map(({ thumb_path, path }) => photoUrl(thumb_path ?? path) ?? ''),
    dimensions: row.product_photos.map(({ width, height }) => ({ width: width ?? undefined, height: height ?? undefined })),
    variants: row.variants.map(({ id, name, sizes, photo_path, thumb_path, status }) => ({
      id, name, sizes: /** @type {string[]} */ (sizes), photo: photoUrl(photo_path),
      thumbnail: photoUrl(thumb_path ?? photo_path), status: /** @type {'available' | 'booked' | 'sold'} */ (status),
    })),
    sizeChart: {
      columns: ['Product Size (up to)', 'Book Fit'],
      rows: row.size_chart_rows.map(({ id, size, product_size, book_fit }) => ({ id, size, product: product_size, bookFit: book_fit })),
    },
  }))
}

export async function loadFaq() {
  return checked(await database().from('faq').select('id, title, body').order('sort').order('id'))
}

/** @template T @param {() => Promise<T>} load */
export async function publicRead(load) {
  try {
    return await load()
  } catch (cause) {
    if (isHttpError(cause)) throw cause
    error(503, 'Katalog sedang sulit dimuat. Coba lagi sebentar.')
  }
}

/** @param {string} body @param {import('$lib/contact').Settings} settings */
export function faqContacts(body, settings) {
  return body.replace(/\[([^\]]+)\]\((https:\/\/wa\.me\/\d+|mailto:[^\s)]+)\)/g, (match, label, href) => {
    if (href === `https://wa.me/${fallback.whatsapp}`) {
      return `[${settings.whatsapp === fallback.whatsapp ? label : '+' + settings.whatsapp}](https://wa.me/${settings.whatsapp})`
    }
    if (href === `mailto:${fallback.email}`) {
      return `[${label === fallback.email ? settings.email : label}](mailto:${settings.email})`
    }
    return match
  })
}

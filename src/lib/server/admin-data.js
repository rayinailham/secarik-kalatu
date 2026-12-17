import { error, fail, isHttpError, isRedirect } from '@sveltejs/kit'
import { checked, database, photoUrl } from './db'
import { DraftError, sizeList, sortChanges } from '$lib/admin-draft'

export const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i

export class FieldError extends Error {
  /** @param {string} field @param {string} message */
  constructor(field, message) {
    super(message)
    this.field = field
  }
}

/** @param {FormData} data @param {string} field @param {string} label @param {number} max @param {boolean} [optional] */
export function field(data, field, label, max, optional = false) {
  const raw = data.get(field)
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (!optional && !value) throw new FieldError(field, `${label} wajib diisi.`)
  if (value.length > max) throw new FieldError(field, `${label} maksimal ${max} karakter.`)
  return value
}

/** @param {FormData} data */
export function productFields(data) {
  const slug = field(data, 'slug', 'Slug', 80)
  if (!/^[a-z0-9-]+$/.test(slug)) throw new FieldError('slug', 'Gunakan huruf kecil, angka, dan tanda hubung.')
  const bullets = data.getAll('bullets').map((line) => String(line).trim()).filter(Boolean)
  if (bullets.length > 20 || bullets.some((line) => line.length > 300)) {
    throw new FieldError('bullets', 'Maksimal 20 poin, masing-masing 300 karakter.')
  }
  return {
    name: field(data, 'name', 'Nama', 100), type: field(data, 'type', 'Jenis', 100), slug,
    desc_id: field(data, 'desc_id', 'Deskripsi', 4000), bullets, sizes: sizeList(data.get('sizes')),
  }
}

/** @param {FormData} data */
export function settingsFields(data) {
  const whatsapp = field(data, 'whatsapp', 'Nomor WhatsApp', 15)
  if (!/^[1-9]\d{6,14}$/.test(whatsapp)) throw new FieldError('whatsapp', 'Masukkan 7–15 digit dengan kode negara.')
  const email = field(data, 'email', 'Email', 254)
  if (!/^[^\s@?&#<>]+@[^\s@?&#<>]+\.[^\s@?&#<>]+$/.test(email)) throw new FieldError('email', 'Masukkan alamat email yang valid.')
  /** @param {string} key @param {string} host @param {string} label */
  function social(key, host, label) {
    const value = field(data, key, label, 300)
    let url
    try { url = new URL(value) } catch { throw new FieldError(key, `Masukkan tautan ${label} yang valid.`) }
    if (url.protocol !== 'https:' || ![host, `www.${host}`].includes(url.hostname) ||
      url.username || url.password || url.port || url.pathname === '/') {
      throw new FieldError(key, `Masukkan tautan profil ${label} dengan HTTPS.`)
    }
    return url.href
  }
  return {
    whatsapp, email, wa_template: field(data, 'wa_template', 'Pesan WhatsApp', 1000),
    instagram: social('instagram', 'instagram.com', 'Instagram'),
    tiktok: social('tiktok', 'tiktok.com', 'TikTok'),
  }
}

/** @typedef {ReturnType<typeof database>} DB */
/** @typedef {{ id: string, sort: number }} Ranked */
/** @typedef {'products' | 'product_photos' | 'variants' | 'faq'} RankedTable */

/** @param {DB} db @param {RankedTable} table @param {string} [product] */
function ranks(db, table, product) {
  const query = db.from(table).select('id, sort')
  return product ? query.eq('product_id', product) : query
}

/**
 * Writes the new order: row n gets sort n × 1024, only rows whose sort changed are updated.
 * @param {DB} db @param {RankedTable} table @param {string[]} order @param {Ranked[]} current @param {string} [product]
 */
export async function saveOrder(db, table, order, current, product) {
  for (const { id, sort } of sortChanges(order, current)) {
    let query = db.from(table).update({ sort }).eq('id', id)
    if (product) query = query.eq('product_id', product)
    checked(await query.select('id').single())
  }
}

/** @param {DB} db @param {RankedTable} table @param {string} [product] */
export async function nextSort(db, table, product) {
  const [last] = checked(await ranks(db, table, product).order('sort', { ascending: false }).limit(1))
  return Math.min(2147483647, (last?.sort ?? -1024) + 1024)
}

/** @param {DB} db @param {string} id */
export async function getProduct(db, id) {
  if (!uuid.test(id)) error(404, 'Produk tidak ditemukan.')
  const row = checked(await db.from('products').select('*').eq('id', id).maybeSingle())
  if (!row) error(404, 'Produk tidak ditemukan.')
  return row
}

/** @param {DB} db @param {string} id */
export async function productEditor(db, id) {
  const product = await getProduct(db, id)
  const [photos, variants] = await Promise.all(
    ['product_photos', 'variants'].map(async (table) =>
      checked(await db.from(table).select('*').eq('product_id', id).order('sort').order('id'))),
  )
  return {
    product,
    photos: photos.map((photo) => ({ ...photo, src: photoUrl(photo.thumb_path ?? photo.path), full: photoUrl(photo.path) })),
    variants: variants.map((variant) => ({ ...variant, src: photoUrl(variant.thumb_path ?? variant.photo_path) })),
  }
}

/** @param {DB} db @param {(string | null | undefined)[]} paths */
export async function removePhotos(db, paths) {
  const keys = [...new Set(paths.filter((path) => path && !path.startsWith('/')))]
  if (keys.length) checked(await db.storage.from('photos').remove(/** @type {string[]} */ (keys)))
}

/** @param {(data: FormData, db: DB, event: import('@sveltejs/kit').RequestEvent) => Promise<unknown>} write */
export function mutation(write) {
  /** @param {import('@sveltejs/kit').RequestEvent} event */
  return async (event) => {
    const form = await event.request.formData()
    const source = String(form.get('source') ?? '').slice(0, 100)
    try {
      await write(form, database(true), event)
      return { saved: true, source }
    } catch (cause) {
      if (isRedirect(cause) || isHttpError(cause)) throw cause
      if (cause instanceof FieldError || cause instanceof DraftError) return fail(400, { field: cause.field, message: cause.message, source })
      if (cause && typeof cause === 'object' && 'code' in cause && cause.code === '23505') {
        return fail(409, { field: 'slug', message: 'Slug ini sudah dipakai.', source })
      }
      return fail(503, { message: 'Perubahan gagal disimpan. Coba lagi.', source })
    }
  }
}

/** @param {DB} db */
export async function listProducts(db) {
  const rows = checked(await db.from('products')
    .select('*, product_photos(path, thumb_path), variants(status)')
    .order('sort').order('id')
    .order('sort', { referencedTable: 'product_photos' }).order('id', { referencedTable: 'product_photos' }))
  return rows.map((row) => ({
    id: row.id, slug: row.slug, name: row.name, type: row.type, published: row.published,
    highlight: row.highlight, priceText: row.price_text, priceOldText: row.price_old_text ?? null, hasDescription: Boolean(row.desc_id?.trim()),
    thumb: photoUrl(row.product_photos[0]?.thumb_path ?? row.product_photos[0]?.path),
    available: row.variants.filter((/** @type {{ status: string }} */ variant) => variant.status === 'available').length,
    booked: row.variants.filter((/** @type {{ status: string }} */ variant) => variant.status === 'booked').length,
    sold: row.variants.filter((/** @type {{ status: string }} */ variant) => variant.status === 'sold').length,
  }))
}


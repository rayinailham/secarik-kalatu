import { randomUUID } from 'node:crypto'
import { env } from '$env/dynamic/private'
import { error, isHttpError, json } from '@sveltejs/kit'
import { storefrontImages } from '$lib/data/storefront'
import { equalText, signature } from '$lib/server/auth'
import { getProduct, nextSort, removePhotos, uuid } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'

/** @typedef {keyof typeof storefrontImages} ImageKind */
/** @typedef {{ kind: ImageKind, id: string, dimensions: { width: number, height: number }[], expiry: number }} StoreTicket */
/** @typedef {{ product: string, variant: string | null, id: string, width: number, height: number, expiry: number }} Ticket */

/** @param {unknown} kind @returns {kind is ImageKind} */
function validKind(kind) {
  return typeof kind === 'string' && Object.hasOwn(storefrontImages, kind)
}

/** @param {StoreTicket} ticket */
function storeFiles({ kind, id, dimensions }) {
  return dimensions.map(({ width, height }) => ({ path: `storefront/${kind}/${id}-${width}.webp`, width, height }))
}

/** @param {Ticket} ticket */
function paths({ product, id, width, height }) {
  const prefix = `${product}/${id}-${width}x${height}`
  return [`${prefix}.webp`, `${prefix}-thumb.webp`]
}

/** @param {string} value */
function readTicket(value) {
  if (typeof value !== 'string' || !/^[\w-]{1,512}\.[\w-]{43}$/.test(value)) error(400, 'Unggahan tidak valid.')
  const [payload, mac] = value.split('.')
  if (!equalText(mac, signature(env.SESSION_SECRET, `upload:${payload}`))) error(400, 'Unggahan tidak valid.')
  const ticket = /** @type {Ticket | StoreTicket} */ (JSON.parse(Buffer.from(payload, 'base64url').toString()))
  if (ticket.expiry < Date.now()) error(400, 'Unggahan kedaluwarsa. Pilih foto lagi.')
  return ticket
}

/** @type {import('./$types').RequestHandler} */
export async function POST({ request, url }) {
  if (request.headers.get('origin') !== url.origin) error(403, 'Asal permintaan tidak valid.')
  const raw = await request.text()
  if (raw.length > 2000) error(400, 'Permintaan terlalu besar.')
  let data
  try { data = JSON.parse(raw) } catch { error(400, 'Permintaan tidak valid.') }

  try {
    const db = database(true)
    const bucket = db.storage.from('photos')
    if (data?.step === 'prepare') {
      if (validKind(data.kind)) {
        const { kind, dimensions } = data
        if (!Array.isArray(dimensions) || dimensions.length !== storefrontImages[kind].length ||
            dimensions.some((image, index) => image?.width !== storefrontImages[kind][index] ||
              !Number.isInteger(image?.height) || image.height < 1 || image.height > 8192 ||
              (kind === 'og' && image.height !== 630))) error(400, 'Ukuran gambar tidak valid.')
        /** @type {StoreTicket} */
        const ticket = { kind, dimensions, id: randomUUID(), expiry: Date.now() + 2 * 60 * 60 * 1000 }
        const payload = Buffer.from(JSON.stringify(ticket)).toString('base64url')
        const uploads = await Promise.all(storeFiles(ticket).map(async ({ path }) => checked(await bucket.createSignedUploadUrl(path)).signedUrl))
        return json({ ticket: `${payload}.${signature(env.SESSION_SECRET, `upload:${payload}`)}`, uploads })
      }
      const { product, variant = null, width, height } = data
      if (typeof product !== 'string' || !uuid.test(product) ||
        (variant !== null && (typeof variant !== 'string' || !uuid.test(variant))) ||
        ![width, height].every((value) => Number.isInteger(value) && value > 0 && value <= 1600)) {
        error(400, 'Ukuran foto atau produk tidak valid.')
      }
      await getProduct(db, product)
      if (variant) checked(await db.from('variants').select('id').eq('id', variant).eq('product_id', product).single())
      const ticket = { product, variant, width, height, id: randomUUID(), expiry: Date.now() + 2 * 60 * 60 * 1000 }
      const payload = Buffer.from(JSON.stringify(ticket)).toString('base64url')
      const uploads = await Promise.all(paths(ticket).map(async (key) => checked(await bucket.createSignedUploadUrl(key)).signedUrl))
      return json({ ticket: `${payload}.${signature(env.SESSION_SECRET, `upload:${payload}`)}`, uploads })
    }
    if (data?.step !== 'finish' && data?.step !== 'cancel') error(400, 'Permintaan tidak valid.')
    const ticket = readTicket(data.ticket)
    if ('kind' in ticket) {
      const files = storeFiles(ticket)
      const key = `storefront_${ticket.kind}`
      const row = checked(await db.from('settings').select('value, updated_at').eq('key', key).maybeSingle())
      if (Array.isArray(row?.value) && row.value[0]?.path === files[0].path) return json({ saved: true })
      if (data.step === 'cancel') {
        await removePhotos(db, files.map(({ path }) => path))
        return json({ saved: false })
      }
      const objects = await Promise.all(files.map(async ({ path }) => checked(await bucket.info(path))))
      if (objects.some((file) => file.contentType !== 'image/webp' || !file.size || file.size > 5 * 1024 * 1024)) {
        error(400, 'Gambar harus berupa WebP hingga 5 MB.')
      }
      if (row) {
        checked(await db.from('settings').update({ value: files }).eq('key', key).eq('updated_at', row.updated_at).select('key').single())
        // shortcut: retain replaced images for ISR pages; remove when no cached page references them.
      } else {
        checked(await db.from('settings').insert({ key, value: files }))
      }
      return json({ saved: true })
    }
    const [path, thumb] = paths(ticket)
    const row = ticket.variant
      ? checked(await db.from('variants').select('id, photo_path, thumb_path').eq('id', ticket.variant).eq('product_id', ticket.product).maybeSingle())
      : checked(await db.from('product_photos').select('id, path').eq('id', ticket.id).eq('product_id', ticket.product).maybeSingle())
    const assigned = row && ('photo_path' in row ? row.photo_path : row.path) === path
    if (assigned) return json({ saved: true })
    if (data.step === 'cancel') {
      await removePhotos(db, [path, thumb])
      return json({ saved: false })
    }
    await getProduct(db, ticket.product)
    const objects = await Promise.all([path, thumb].map(async (key) => checked(await bucket.info(key))))
    if (objects.some((file) => file.contentType !== 'image/webp' || !file.size || file.size > 5 * 1024 * 1024)) {
      error(400, 'Foto harus berupa WebP hingga 5 MB.')
    }
    if (ticket.variant) {
      if (!row || !('photo_path' in row)) error(404, 'Varian tidak ditemukan.')
      let update = db.from('variants').update({ photo_path: path, thumb_path: thumb })
        .eq('id', ticket.variant).eq('product_id', ticket.product)
      update = row.photo_path ? update.eq('photo_path', row.photo_path) : update.is('photo_path', null)
      checked(await update.select('id').single())
      await removePhotos(db, [row.photo_path, row.thumb_path])
    } else {
      checked(await db.from('product_photos').insert({
        id: ticket.id, product_id: ticket.product, path, thumb_path: thumb,
        width: ticket.width, height: ticket.height,
        sort: await nextSort(db, 'product_photos', ticket.product),
      }))
    }
    return json({ saved: true })
  } catch (cause) {
    if (isHttpError(cause)) throw cause
    error(503, 'Foto gagal disimpan. Coba lagi.')
  }
}

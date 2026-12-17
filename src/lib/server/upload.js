// Photos go to storage when a page is saved: /admin/api/upload signs a ticket and upload URLs, the browser puts the
// files there, and the page's save action claims the ticket. Unclaimed files stay invisible in the bucket.
import { env } from '$env/dynamic/private'
import { storefrontImages } from '$lib/data/storefront'
import { equalText, signature } from './auth'
import { checked } from './db'
import { FieldError } from './admin-data'

/** @typedef {keyof typeof storefrontImages} ImageKind */
/** @typedef {{ kind: ImageKind, id: string, dimensions: { width: number, height: number }[], expiry: number }} StoreTicket */
/** @typedef {{ product: string, variant: string | null, id: string, width: number, height: number, expiry: number }} Ticket */

/** @param {Ticket | StoreTicket} ticket */
export function signTicket(ticket) {
  const payload = Buffer.from(JSON.stringify(ticket)).toString('base64url')
  return `${payload}.${signature(env.SESSION_SECRET, `upload:${payload}`)}`
}

/** @param {unknown} value @param {string} field */
export function readTicket(value, field) {
  if (typeof value !== 'string' || !/^[\w-]{1,512}\.[\w-]{43}$/.test(value)) throw new FieldError(field, 'Unggahan tidak valid.')
  const [payload, mac] = value.split('.')
  if (!equalText(mac, signature(env.SESSION_SECRET, `upload:${payload}`))) throw new FieldError(field, 'Unggahan tidak valid.')
  const ticket = /** @type {Ticket | StoreTicket} */ (JSON.parse(Buffer.from(payload, 'base64url').toString()))
  if (ticket.expiry < Date.now()) throw new FieldError(field, 'Unggahan kedaluwarsa. Pilih foto lagi.')
  return ticket
}

/** @param {StoreTicket} ticket */
export function storeFiles({ kind, id, dimensions }) {
  return dimensions.map(({ width, height }) => ({ path: `storefront/${kind}/${id}-${width}.webp`, width, height }))
}

/** @param {Ticket} ticket */
export function photoPaths({ product, id, width, height }) {
  const prefix = `${product}/${id}-${width}x${height}`
  return [`${prefix}.webp`, `${prefix}-thumb.webp`]
}

/** Every uploaded file must be a WebP of at most 5 MB. @param {import('./admin-data').DB} db @param {string[]} paths @param {string} field */
export async function checkFiles(db, paths, field) {
  const bucket = db.storage.from('photos')
  const objects = await Promise.all(paths.map(async (path) => {
    const { data, error } = await bucket.info(path)
    if (error) throw new FieldError(field, 'Foto belum terunggah. Simpan lagi.')
    return data
  }))
  if (objects.some((file) => file.contentType !== 'image/webp' || !file.size || file.size > 5 * 1024 * 1024)) {
    throw new FieldError(field, 'Foto harus berupa WebP hingga 5 MB.')
  }
}

/** A product or variant photo ticket for this product. @param {unknown} value @param {string} product @param {string | null} variant */
export function photoTicket(value, product, variant) {
  const ticket = readTicket(value, 'draft')
  if ('kind' in ticket || ticket.product !== product || ticket.variant !== variant) throw new FieldError('draft', 'Unggahan tidak valid.')
  return ticket
}

/** @param {import('./admin-data').DB} db @param {unknown} value @param {ImageKind} kind */
export async function claimStoreImage(db, value, kind) {
  const ticket = readTicket(value, kind)
  if (!('kind' in ticket) || ticket.kind !== kind) throw new FieldError(kind, 'Unggahan tidak valid.')
  const files = storeFiles(ticket)
  await checkFiles(db, files.map(({ path }) => path), kind)
  // shortcut: replaced images stay in the bucket for cached pages; remove them once no cached page can reference them.
  checked(await db.from('settings').upsert({ key: `storefront_${kind}`, value: files }))
}

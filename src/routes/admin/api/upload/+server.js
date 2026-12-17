import { randomUUID } from 'node:crypto'
import { error, isHttpError, json } from '@sveltejs/kit'
import { storefrontImages } from '$lib/data/storefront'
import { uuid } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { photoPaths, signTicket, storeFiles } from '$lib/server/upload'

/** @param {unknown} kind @returns {kind is keyof typeof storefrontImages} */
function validKind(kind) {
  return typeof kind === 'string' && Object.hasOwn(storefrontImages, kind)
}

// Signs upload URLs for photos picked in the admin; the page's save action claims them.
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
    /** @param {string[]} paths @param {import('$lib/server/upload').Ticket | import('$lib/server/upload').StoreTicket} ticket */
    const sign = async (paths, ticket) => json({
      ticket: signTicket(ticket),
      uploads: await Promise.all(paths.map(async (path) => checked(await bucket.createSignedUploadUrl(path)).signedUrl)),
    })
    // Drafts can wait for days before they are published.
    const expiry = Date.now() + 60 * 24 * 60 * 60 * 1000
    if (validKind(data?.kind)) {
      const { kind, dimensions } = data
      if (!Array.isArray(dimensions) || dimensions.length !== storefrontImages[kind].length ||
          dimensions.some((image, index) => image?.width !== storefrontImages[kind][index] ||
            !Number.isInteger(image?.height) || image.height < 1 || image.height > 8192 ||
            (kind === 'og' && image.height !== 630))) error(400, 'Ukuran gambar tidak valid.')
      const ticket = { kind, dimensions, id: randomUUID(), expiry }
      return await sign(storeFiles(ticket).map(({ path }) => path), ticket)
    }
    // The product or variant may exist only in a draft: ids are checked when the ticket is claimed.
    const { product, variant = null, width, height } = data ?? {}
    if (typeof product !== 'string' || !uuid.test(product) ||
      (variant !== null && (typeof variant !== 'string' || !uuid.test(variant))) ||
      ![width, height].every((value) => Number.isInteger(value) && value > 0 && value <= 1600)) {
      error(400, 'Ukuran foto atau produk tidak valid.')
    }
    const ticket = { product, variant, width, height, id: randomUUID(), expiry }
    return await sign(photoPaths(ticket), ticket)
  } catch (cause) {
    if (isHttpError(cause)) throw cause
    error(503, 'Foto gagal disiapkan. Coba lagi.')
  }
}

import { error, redirect } from '@sveltejs/kit'
import { field, FieldError, mutation, nextSort, productFields, removePhotos, saveOrder, uuid } from '$lib/server/admin-data'
import { checked, database, photoUrl } from '$lib/server/db'
import { deleteDraft, draftJson, loadDraft } from '$lib/server/drafts'
import { publicRead } from '$lib/server/public-data'
import { checkFiles, photoPaths, photoTicket, readTicket } from '$lib/server/upload'
import { DraftError, photoList, readJson, variantList } from '$lib/admin-draft'
import { parseChart } from '$lib/size-chart'
import { oldPriceTooLow } from '$lib/price'

/** @param {import('$lib/server/admin-data').DB} db @param {string} id */
async function liveProduct(db, id) {
  const product = checked(await db.from('products').select('*').eq('id', id).maybeSingle())
  if (!product) return null
  const [photos, variants] = await Promise.all(['product_photos', 'variants'].map(async (table) =>
    checked(await db.from(table).select('*').eq('product_id', id).order('sort').order('id'))))
  return { product, photos, variants }
}

/** Preview address of an uploaded, not yet published photo. @param {unknown} value */
function ticketPhoto(value) {
  try {
    const ticket = readTicket(value, 'draft')
    if ('kind' in ticket) return null
    const [path, thumb] = photoPaths(ticket)
    return { ticket: /** @type {string} */ (value), src: photoUrl(thumb), full: photoUrl(path), width: ticket.width, height: ticket.height }
  } catch { return null }
}

/** @type {import('./$types').PageServerLoad} */
export const load = ({ params, url }) => publicRead(async () => {
  const id = params.id
  if (!uuid.test(id)) error(404, 'Produk tidak ditemukan.')
  const db = database(true)
  const [live, draft] = await Promise.all([liveProduct(db, id), loadDraft(db, `product:${id}`)])
  if (!live && !draft && !url.searchParams.has('baru')) error(404, 'Produk tidak ditemukan.')
  const base = live?.product ?? {
    id, name: '', type: '', slug: '', desc_id: '', bullets: [], sizes: [], price_text: '', price_old_text: '',
    published: true, highlight: false, size_chart: null,
  }
  const livePhotos = (live?.photos ?? []).map((photo) => ({ id: photo.id, src: photoUrl(photo.thumb_path ?? photo.path), full: photoUrl(photo.path), width: photo.width, height: photo.height }))
  const liveVariants = (live?.variants ?? []).map((variant) => ({
    id: variant.id, name: variant.name, sizes: /** @type {string[]} */ (variant.sizes), status: variant.status,
    src: photoUrl(variant.thumb_path ?? variant.photo_path), ticket: /** @type {string | undefined} */ (undefined),
  }))
  let product = base, photos = livePhotos, variants = liveVariants
  if (draft) {
    // The draft is shown instead of the live product. Drafts can be half typed, so they are read leniently.
    const form = draft.form
    /** @param {string} key @param {unknown} fallback */
    const text = (key, fallback) => { const value = form.get(key); return typeof value === 'string' ? value : fallback }
    const state = draftJson(form, 'draft') ?? {}
    const chart = draftJson(form, 'chart')
    product = {
      ...base, name: text('name', base.name), type: text('type', base.type), slug: text('slug', base.slug), desc_id: text('desc_id', base.desc_id),
      price_text: text('price_text', base.price_text), price_old_text: text('price_old_text', base.price_old_text),
      bullets: form.has('name') ? form.getAll('bullets').map(String) : base.bullets,
      sizes: String(text('sizes', base.sizes.join(', '))).split(',').map((size) => size.trim()).filter(Boolean),
      published: typeof state.published === 'boolean' ? state.published : base.published,
      highlight: typeof state.highlight === 'boolean' ? state.highlight : base.highlight,
      size_chart: Array.isArray(chart?.columns) && Array.isArray(chart?.rows) ? chart : base.size_chart,
    }
    const byId = new Map(livePhotos.map((photo) => [photo.id, photo]))
    if (Array.isArray(state.photos)) {
      photos = state.photos.flatMap((/** @type {{ id?: string, ticket?: string }} */ item) => {
        const photo = item?.id ? byId.get(item.id) : ticketPhoto(item?.ticket)
        return photo ? [photo] : []
      })
    }
    const variantsById = new Map(liveVariants.map((variant) => [variant.id, variant]))
    if (Array.isArray(state.variants)) {
      variants = state.variants.filter((/** @type {{ id?: unknown }} */ item) => typeof item?.id === 'string' && uuid.test(item.id))
        .map((/** @type {{ id: string, name?: unknown, sizes?: unknown, status?: unknown, ticket?: unknown }} */ item) => {
          const saved = variantsById.get(item.id)
          const upload = item.ticket ? ticketPhoto(item.ticket) : null
          return {
            id: item.id, name: String(item.name ?? ''), sizes: String(item.sizes ?? '').split(',').map((size) => size.trim()).filter(Boolean),
            status: ['available', 'booked', 'sold'].includes(String(item.status)) ? String(item.status) : 'available',
            src: upload?.src ?? saved?.src ?? null, ticket: upload?.ticket,
          }
        })
    }
  }
  return {
    product, photos, variants, isNew: !live, savedAt: draft?.savedAt ?? null,
    webSlug: live?.product.published ? live.product.slug : null,
  }
})

/** @type {import('./$types').Actions} */
export const actions = {
  // The whole page is one draft: text, switches, photos, variants and size chart are written together.
  // Publikasikan: the whole draft (text, switches, photos, variants, size chart) is written, then the draft is removed.
  save: mutation(async (data, db, { params }) => {
    const id = params.id ?? ''
    if (!uuid.test(id)) error(404, 'Produk tidak ditemukan.')
    const fields = productFields(data)
    const price = { price_text: field(data, 'price_text', 'Harga', 40, true) || null }
    const old = { price_old_text: field(data, 'price_old_text', 'Harga coret', 40, true) || null }
    if (oldPriceTooLow(price.price_text, old.price_old_text)) throw new FieldError('price_old_text', 'Harga coret harus lebih tinggi dari harga.')
    const draft = readJson(data.get('draft'), 'draft')
    if (typeof draft?.published !== 'boolean' || typeof draft.highlight !== 'boolean') throw new DraftError('draft', 'Perubahan tidak terbaca. Muat ulang halaman lalu ulangi.')
    const photos = photoList(draft.photos).map((photo) => ({ ...photo, upload: photo.ticket ? photoTicket(photo.ticket, id, null) : null }))
    const variants = variantList(draft.variants).map((variant) => ({ ...variant, upload: variant.ticket ? photoTicket(variant.ticket, id, variant.id) : null }))
    let chart
    try { chart = parseChart(data.get('chart')) } catch (cause) { throw new FieldError('chart', cause instanceof Error ? cause.message : 'Size chart tidak valid.') }

    const saved = await liveProduct(db, id) ?? { product: null, photos: [], variants: [] }
    const savedPhotos = new Map(saved.photos.map((photo) => [photo.id, photo]))
    const savedVariants = new Map(saved.variants.map((variant) => [variant.id, variant]))
    if (photos.some((photo) => photo.id && !savedPhotos.has(photo.id))) throw new FieldError('draft', 'Ada foto yang sudah dihapus di tempat lain. Muat ulang halaman.')
    const uploads = [...photos, ...variants].flatMap(({ upload }) => upload ? photoPaths(upload) : [])
    if (uploads.length) await checkFiles(db, uploads, 'draft')

    const row = { ...fields, ...price, ...old, published: draft.published, highlight: draft.highlight, size_chart: chart }
    if (saved.product) {
      checked(await db.from('products').update(row).eq('id', id).select('id').single())
    } else {
      checked(await db.from('products').insert({ ...row, id, sort: await nextSort(db, 'products') }))
    }

    const keptPhotos = new Set(photos.map((photo) => photo.id))
    const goneShots = saved.photos.filter((photo) => !keptPhotos.has(photo.id))
    if (goneShots.length) {
      checked(await db.from('product_photos').delete().eq('product_id', id).in('id', goneShots.map((photo) => photo.id)))
      await removePhotos(db, goneShots.flatMap((photo) => [photo.path, photo.thumb_path]))
    }
    const order = photos.map((photo) => photo.id ?? /** @type {{ id: string }} */ (photo.upload).id)
    for (const [index, { upload }] of photos.entries()) {
      if (!upload) continue
      const [path, thumb] = photoPaths(upload)
      checked(await db.from('product_photos').insert({ id: upload.id, product_id: id, path, thumb_path: thumb, width: upload.width, height: upload.height, sort: (index + 1) * 1024 }))
    }
    await saveOrder(db, 'product_photos', order,
      [...saved.photos, ...photos.flatMap(({ upload }, index) => upload ? [{ id: upload.id, sort: (index + 1) * 1024 }] : [])], id)

    const keptVariants = new Set(variants.map((variant) => variant.id))
    const goneVariants = saved.variants.filter((variant) => !keptVariants.has(variant.id))
    if (goneVariants.length) {
      checked(await db.from('variants').delete().eq('product_id', id).in('id', goneVariants.map((variant) => variant.id)))
      await removePhotos(db, goneVariants.flatMap((variant) => [variant.photo_path, variant.thumb_path]))
    }
    for (const [index, { id: key, name, sizes, status, upload }] of variants.entries()) {
      const before = savedVariants.get(key)
      const photo = upload ? (([photo_path, thumb_path]) => ({ photo_path, thumb_path }))(photoPaths(upload)) : {}
      const sort = (index + 1) * 1024
      if (!before) {
        checked(await db.from('variants').insert({ id: key, product_id: id, name, sizes, status, sort, ...photo }))
        continue
      }
      const changes = Object.fromEntries(Object.entries({ name, sizes, status, sort, ...photo })
        .filter(([column, value]) => JSON.stringify(before[column]) !== JSON.stringify(value)))
      if (!Object.keys(changes).length) continue
      checked(await db.from('variants').update(changes).eq('product_id', id).eq('id', key).select('id').single())
      if (upload) await removePhotos(db, [before.photo_path, before.thumb_path])
    }
    await deleteDraft(db, `product:${id}`)
  }),
  delete: mutation(async (data, db, { params, cookies }) => {
    if (data.get("confirmed") !== "true") throw new FieldError("confirmed", "Konfirmasi penghapusan dulu.")
    const id = params.id ?? ''
    const { photos, variants } = await liveProduct(db, id) ?? { photos: [], variants: [] }
    await deleteDraft(db, `product:${id}`)
    await removePhotos(db, [
      ...photos.flatMap((photo) => [photo.path, photo.thumb_path]),
      ...variants.flatMap((variant) => [variant.photo_path, variant.thumb_path]),
    ])
    const bucket = db.storage.from('photos')
    // Delete from the product folder in batches, including uploads left by a closed tab.
    while (true) {
      const files = checked(await bucket.list(id, { limit: 100 }))
      const keys = files.filter((file) => file.id).map((file) => `${id}/${file.name}`)
      if (!keys.length) break
      const removed = checked(await bucket.remove(keys))
      if (!removed.length) throw new Error('Product photo cleanup did not progress')
    }
    checked(await db.from('products').delete().eq('id', id))
    cookies.set('kalatu_deleted', '1', { path: '/admin', maxAge: 60 })
    redirect(303, '/admin/products')
  }),
}

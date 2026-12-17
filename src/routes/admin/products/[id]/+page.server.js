import { redirect } from '@sveltejs/kit'
import { field, FieldError, getProduct, mutation, productEditor, productFields, removePhotos, saveOrder } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { publicRead } from '$lib/server/public-data'
import { checkFiles, photoPaths, photoTicket } from '$lib/server/upload'
import { DraftError, photoList, readJson, variantList } from '$lib/admin-draft'
import { parseChart } from '$lib/size-chart'

/** @type {import('./$types').PageServerLoad} */
export async function load({ params, cookies }) {
  const data = await publicRead(() => productEditor(database(true), params.id))
  const created = cookies.get('kalatu_created') === params.id
  if (created) cookies.delete('kalatu_created', { path: '/admin' })
  return { ...data, created }
}

/** @template T @param {(data: FormData, db: ReturnType<typeof database>, id: string, product: Awaited<ReturnType<typeof getProduct>>) => Promise<T>} write */
function forProduct(write) {
  return mutation(async (data, db, { params }) => {
    const product = await getProduct(db, params.id ?? '')
    return write(data, db, product.id, product)
  })
}

/** @type {import('./$types').Actions} */
export const actions = {
  // The whole page is one draft: text, switches, photos, variants and size chart are written together.
  save: forProduct(async (data, db, id, product) => {
    const fields = productFields(data)
    const price = 'price_text' in product ? { price_text: field(data, 'price_text', 'Harga', 40, true) || null } : {}
    const old = 'price_old_text' in product ? { price_old_text: field(data, 'price_old_text', 'Harga coret', 40, true) || null } : {}
    const draft = readJson(data.get('draft'), 'draft')
    if (typeof draft?.published !== 'boolean' || typeof draft.highlight !== 'boolean') throw new DraftError('draft', 'Perubahan tidak terbaca. Muat ulang halaman lalu ulangi.')
    const photos = photoList(draft.photos).map((photo) => ({ ...photo, upload: photo.ticket ? photoTicket(photo.ticket, id, null) : null }))
    const variants = variantList(draft.variants).map((variant) => ({ ...variant, upload: variant.ticket ? photoTicket(variant.ticket, id, variant.id) : null }))
    let chart
    try { chart = parseChart(data.get('chart')) } catch (cause) { throw new FieldError('chart', cause instanceof Error ? cause.message : 'Size chart tidak valid.') }

    const saved = await productEditor(db, id)
    const savedPhotos = new Map(saved.photos.map((photo) => [photo.id, photo]))
    const savedVariants = new Map(saved.variants.map((variant) => [variant.id, variant]))
    if (photos.some((photo) => photo.id && !savedPhotos.has(photo.id))) throw new FieldError('draft', 'Ada foto yang sudah dihapus di tempat lain. Muat ulang halaman.')
    const uploads = [...photos, ...variants].flatMap(({ upload }) => upload ? photoPaths(upload) : [])
    if (uploads.length) await checkFiles(db, uploads, 'draft')

    checked(await db.from('products').update({ ...fields, ...price, ...old, published: draft.published, highlight: draft.highlight, size_chart: chart }).eq('id', id).select('id').single())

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
  }),
  delete: mutation(async (data, db, { params, cookies }) => {
    if (data.get("confirmed") !== "true") throw new FieldError("confirmed", "Konfirmasi penghapusan dulu.")
    const id = params.id ?? ''
    const { photos, variants } = await productEditor(db, id)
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
    checked(await db.from('products').delete().eq('id', id).select('id').single())
    cookies.set('kalatu_deleted', '1', { path: '/admin', maxAge: 60 })
    redirect(303, '/admin/products')
  }),
}

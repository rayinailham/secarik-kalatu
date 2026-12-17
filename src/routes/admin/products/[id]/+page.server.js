import { redirect } from '@sveltejs/kit'
import {
  field, FieldError, getProduct, mutation, nextSort, productEditor, productFields, removePhotos,
  reorder, rowId, statusField, toggleProduct, variantFields,
} from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { publicRead } from '$lib/server/public-data'
import { parseChart, sortBySize } from '$lib/size-chart'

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
  save: forProduct(async (data, db, id, product) => {
    const fields = productFields(data)
    const price = 'price_text' in product ? { price_text: field(data, 'price_text', 'Harga', 40, true) || null } : {}
    const old = 'price_old_text' in product ? { price_old_text: field(data, 'price_old_text', 'Harga coret', 40, true) || null } : {}
    checked(await db.from('products').update({ ...fields, ...price, ...old }).eq('id', id).select('id').single())
  }),
  toggle: forProduct((data, db, id) => toggleProduct(db, data, id)),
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
  photoMove: forProduct((data, db, id) => reorder(db, 'product_photos', data, id)),
  photoDelete: forProduct(async (data, db, id) => {
    const photo = checked(await db.from('product_photos').select('id, path, thumb_path').eq('product_id', id).eq('id', rowId(data)).single())
    await removePhotos(db, [photo.path, photo.thumb_path])
    checked(await db.from('product_photos').delete().eq('id', photo.id).eq('product_id', id))
  }),
  variantAdd: forProduct(async (data, db, id) => {
    const fields = variantFields(data)
    checked(await db.from('variants').insert({ ...fields, product_id: id, sort: await nextSort(db, 'variants', id) }))
  }),
  variantSave: forProduct(async (data, db, id) => {
    checked(await db.from('variants').update(variantFields(data)).eq('product_id', id).eq('id', rowId(data)).select('id').single())
  }),
  variantStatus: forProduct(async (data, db, id) => {
    checked(await db.from('variants').update({ status: statusField(data) }).eq('product_id', id).eq('id', rowId(data)).select('id').single())
  }),
  variantMove: forProduct((data, db, id) => reorder(db, 'variants', data, id)),
  variantDelete: forProduct(async (data, db, id) => {
    const variant = checked(await db.from('variants').select('id, photo_path, thumb_path').eq('product_id', id).eq('id', rowId(data)).single())
    await removePhotos(db, [variant.photo_path, variant.thumb_path])
    checked(await db.from('variants').delete().eq('product_id', id).eq('id', variant.id))
  }),
  chartSave: forProduct(async (data, db, id) => {
    let chart
    try { chart = parseChart(data.get('chart')) } catch (cause) { throw new FieldError('chart', cause instanceof Error ? cause.message : 'Size chart tidak valid.') }
    checked(await db.from('products').update({ size_chart: chart }).eq('id', id).select('id').single())
  }),
  variantSort: forProduct(async (data, db, id, product) => {
    const rows = checked(await db.from('variants').select('id, sizes').eq('product_id', id))
    const order = sortBySize(rows, product.sizes ?? [])
    for (const [index, variant] of order.entries()) {
      checked(await db.from('variants').update({ sort: (index + 1) * 1024 }).eq('product_id', id).eq('id', variant))
    }
  }),
}

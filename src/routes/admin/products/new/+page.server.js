import { redirect } from '@sveltejs/kit'
import { field, mutation, nextSort, productFields } from '$lib/server/admin-data'
import { checked } from '$lib/server/db'

/** @type {import('./$types').Actions} */
export const actions = {
  default: mutation(async (data, db, { cookies }) => {
    const fields = productFields(data)
    const price = {
      price_text: field(data, 'price_text', 'Harga', 40, true) || null,
      price_old_text: field(data, 'price_old_text', 'Harga coret', 40, true) || null,
    }
    const product = checked(await db.from('products').insert({ ...fields, ...price, sort: await nextSort(db, 'products') }).select('id').single())
    cookies.set('kalatu_created', product.id, { path: '/admin', maxAge: 60 })
    redirect(303, `/admin/products/${product.id}`)
  }),
}

import { listProducts, mutation, reorder, rowId, toggleProduct } from '$lib/server/admin-data'
import { database } from '$lib/server/db'
import { publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = ({ cookies }) => publicRead(async () => {
  const deleted = cookies.get('kalatu_deleted') === '1'
  if (deleted) cookies.delete('kalatu_deleted', { path: '/admin' })
  return { deleted, products: await listProducts(database(true)) }
})

/** @type {import('./$types').Actions} */
export const actions = {
  toggle: mutation((data, db) => toggleProduct(db, data, rowId(data))),
  move: mutation((data, db) => reorder(db, 'products', data)),
}

import { FieldError, mutation, reorder, rowId } from '$lib/server/admin-data'
import { checked, database, photoUrl } from '$lib/server/db'
import { publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = ({ cookies }) => publicRead(async () => {
  const rows = checked(await database(true).from('products')
    .select('id, slug, name, type, published, highlight, product_photos(path, thumb_path)')
    .order('sort').order('id').order('sort', { referencedTable: 'product_photos' }).order('id', { referencedTable: 'product_photos' }))
  const deleted = cookies.get('kalatu_deleted') === '1'
  if (deleted) cookies.delete('kalatu_deleted', { path: '/admin' })
  return { deleted, products: rows.map((row) => ({
    ...row, thumb: photoUrl(row.product_photos[0]?.thumb_path ?? row.product_photos[0]?.path),
  })) }
})

/** @type {import('./$types').Actions} */
export const actions = {
  toggle: mutation(async (data, db) => {
    const field = data.get('field')
    const value = data.get('value')
    if ((field !== 'highlight' && field !== 'published') || (value !== 'true' && value !== 'false')) {
      throw new FieldError('field', 'Pilihan tidak valid.')
    }
    checked(await db.from('products').update({ [field]: value === 'true' }).eq('id', rowId(data)).select('id').single())
  }),
  move: mutation((data, db) => reorder(db, 'products', data)),
}

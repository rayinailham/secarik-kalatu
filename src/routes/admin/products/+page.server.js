import { FieldError, listProducts, mutation, saveOrder } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { loadStorefront, publicRead } from '$lib/server/public-data'
import { catalogList, readJson } from '$lib/admin-draft'

/** @type {import('./$types').PageServerLoad} */
export const load = ({ cookies }) => publicRead(async () => {
  const deleted = cookies.get('kalatu_deleted') === '1'
  if (deleted) cookies.delete('kalatu_deleted', { path: '/admin' })
  const db = database(true)
  const [products, storefront] = await Promise.all([listProducts(db), loadStorefront(db)])
  return { deleted, products, catalog: { title: storefront.catalogHeading, intro: storefront.catalogIntro } }
})

/** @type {import('./$types').Actions} */
export const actions = {
  // Order and switches of the whole catalog, saved together.
  save: mutation(async (data, db) => {
    const draft = catalogList(readJson(data.get('draft'), 'catalog'))
    const saved = checked(await db.from('products').select('id, sort, published, highlight'))
    const rows = new Map(saved.map((row) => [row.id, row]))
    if (draft.length !== saved.length || draft.some(({ id }) => !rows.has(id))) {
      throw new FieldError('catalog', 'Katalog berubah di tempat lain. Muat ulang halaman.')
    }
    for (const { id, published, highlight } of draft) {
      const row = rows.get(id)
      if (row?.published !== published || row?.highlight !== highlight) {
        checked(await db.from('products').update({ published, highlight }).eq('id', id).select('id').single())
      }
    }
    await saveOrder(db, 'products', draft.map(({ id }) => id), saved)
  }),
}

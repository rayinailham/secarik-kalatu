import { FieldError, listProducts, mutation, saveOrder } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { loadStorefront, publicRead } from '$lib/server/public-data'
import { catalogList, readJson } from '$lib/admin-draft'
import { deleteDraft, draftJson, loadDraft, newProductDrafts } from '$lib/server/drafts'

/** @type {import('./$types').PageServerLoad} */
export const load = ({ cookies }) => publicRead(async () => {
  const deleted = cookies.get('kalatu_deleted') === '1'
  if (deleted) cookies.delete('kalatu_deleted', { path: '/admin' })
  const db = database(true)
  const [live, storefront, draft] = await Promise.all([listProducts(db), loadStorefront(db), loadDraft(db, 'catalog')])
  const { drafted, fresh } = await newProductDrafts(db, new Set(live.map((product) => product.id)))
  let products = live.map((product) => ({ ...product, drafted: drafted.has(product.id) }))
  const state = draft ? draftJson(draft.form, 'draft') : null
  if (Array.isArray(state)) {
    // The catalog draft keeps its order and switches; products added since then go at the end.
    const byId = new Map(products.map((product) => [product.id, product]))
    const ordered = state.flatMap((/** @type {{ id?: string, published?: unknown, highlight?: unknown }} */ item) => {
      const product = item?.id ? byId.get(item.id) : null
      if (!product) return []
      byId.delete(product.id)
      return [{ ...product, published: item.published === true, highlight: item.highlight === true }]
    })
    products = [...ordered, ...byId.values()]
  }
  return { deleted, products, newDrafts: fresh, savedAt: draft?.savedAt ?? null, catalog: { title: storefront.catalogHeading, intro: storefront.catalogIntro } }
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
    await deleteDraft(db, 'catalog')
  }),
}

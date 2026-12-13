import { storefrontDefaults, storefrontSections } from '$lib/data/storefront'
import { field, listProducts, mutation, rowId, toggleProduct } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { loadFaq, loadSettings, loadStorefront, publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const db = database(true)
  const [storefront, products, settings, faq] = await Promise.all([loadStorefront(db), listProducts(db), loadSettings(db), loadFaq()])
  return { storefront, products, settings, faq }
})

/** @type {import('./$types').Actions} */
export const actions = {
  save: mutation(async (form, db) => {
    /** @type {Record<string, string | boolean>} */
    const changed = Object.fromEntries(storefrontSections.flatMap(({ fields }) => fields).map(([key, label, max, optional]) => [
      key, field(form, key, label, max, optional),
    ]))
    changed.showHighlights = form.has('showHighlights')
    const preset = /** @type {Record<string, string | boolean>} */ (storefrontDefaults)
    const overrides = Object.fromEntries(Object.entries(changed).filter(([key, value]) => preset[key] !== value))
    if (Object.keys(overrides).length) {
      checked(await db.from('settings').upsert({ key: 'storefront', value: overrides }))
    } else {
      checked(await db.from('settings').delete().eq('key', 'storefront'))
    }
  }),
  toggle: mutation((data, db) => toggleProduct(db, data, rowId(data))),
}

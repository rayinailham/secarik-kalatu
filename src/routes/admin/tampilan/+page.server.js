import { storefrontDefaults, storefrontSections } from '$lib/data/storefront'
import { field, FieldError, listProducts, mutation } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { loadFaq, loadSettings, loadStorefront, publicRead } from '$lib/server/public-data'
import { claimStoreImage } from '$lib/server/upload'
import { idList, readJson } from '$lib/admin-draft'

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const db = database(true)
  const [storefront, products, settings, faq] = await Promise.all([loadStorefront(db), listProducts(db), loadSettings(db), loadFaq()])
  return { storefront, products, settings, faq }
})

/** @type {import('./$types').Actions} */
export const actions = {
  // Texts, highlight switches and new photos of the home page, saved together.
  save: mutation(async (form, db) => {
    const highlights = readJson(form.get('highlights') ?? '{}', 'highlights')
    const images = readJson(form.get('images') ?? '{}', 'images')
    if (!highlights || typeof highlights !== 'object' || Object.values(highlights).some((value) => typeof value !== 'boolean') ||
        !images || typeof images !== 'object' || Object.keys(images).some((kind) => !['hero', 'footer', 'og'].includes(kind))) {
      throw new FieldError('highlights', 'Perubahan tidak terbaca. Muat ulang halaman lalu ulangi.')
    }
    idList(Object.keys(highlights), 'highlights')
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
    for (const [kind, ticket] of Object.entries(images)) await claimStoreImage(db, ticket, /** @type {'hero' | 'footer' | 'og'} */ (kind))
    const saved = checked(await db.from('products').select('id, highlight').in('id', Object.keys(highlights)))
    for (const { id, highlight } of saved) {
      if (highlights[id] !== highlight) checked(await db.from('products').update({ highlight: highlights[id] }).eq('id', id).select('id').single())
    }
  }),
}

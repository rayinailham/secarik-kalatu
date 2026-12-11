import { faqFields, mutation, nextSort, reorder, rowId } from '$lib/server/admin-data'
import { checked } from '$lib/server/db'
import { loadFaq, publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = async () => ({ entries: await publicRead(loadFaq) })

/** @type {import('./$types').Actions} */
export const actions = {
  add: mutation(async (data, db) => {
    const fields = faqFields(data)
    checked(await db.from('faq').insert({ ...fields, sort: await nextSort(db, 'faq') }))
  }),
  save: mutation(async (data, db) => {
    const fields = faqFields(data)
    const id = rowId(data)
    const original = checked(await db.from('faq').select('title, body').eq('id', id).single())
    if (original.title !== fields.title || original.body !== fields.body) {
      checked(await db.from('faq').update(fields).eq('id', id).select('id').single())
    }
  }),
  move: mutation((data, db) => reorder(db, 'faq', data)),
  delete: mutation(async (data, db) => {
    checked(await db.from('faq').delete().eq('id', rowId(data)).select('id').single())
  }),
}

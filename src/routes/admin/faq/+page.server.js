import { mutation } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { loadFaq, publicRead } from '$lib/server/public-data'
import { faqList, readJson } from '$lib/admin-draft'
import { deleteDraft, draftJson, loadDraft } from '$lib/server/drafts'

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const [live, draft] = await Promise.all([loadFaq(), loadDraft(database(true), 'faq')])
  const state = draft ? draftJson(draft.form, 'draft') : null
  const entries = Array.isArray(state)
    ? state.filter((item) => item && typeof item === 'object').map((item) => ({
      id: typeof item.id === 'string' ? item.id : null, title: String(item.title ?? ''), body: String(item.body ?? ''),
    }))
    : live.map(({ id, title, body }) => ({ id, title, body }))
  return { entries, live: live.length, savedAt: draft?.savedAt ?? null }
})

/** @type {import('./$types').Actions} */
export const actions = {
  // The whole list is one draft: edits, new questions, removals and order are written together.
  save: mutation(async (data, db) => {
    const draft = faqList(readJson(data.get('draft'), 'faq'))
    const saved = checked(await db.from('faq').select('id, title, body, sort'))
    const kept = new Set(draft.map(({ id }) => id))
    const gone = saved.filter(({ id }) => !kept.has(id)).map(({ id }) => id)
    if (gone.length) checked(await db.from('faq').delete().in('id', gone))
    const rows = new Map(saved.map((row) => [row.id, row]))
    for (const [index, { id, title, body }] of draft.entries()) {
      const sort = (index + 1) * 1024
      const row = id ? rows.get(id) : null
      if (!row) {
        checked(await db.from('faq').insert({ title, body, sort }))
      } else if (row.title !== title || row.body !== body || row.sort !== sort) {
        checked(await db.from('faq').update({ title, body, sort }).eq('id', row.id).select('id').single())
      }
    }
    await deleteDraft(db, 'faq')
  }),
}

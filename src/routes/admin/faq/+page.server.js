import { mutation } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { loadFaq, publicRead } from '$lib/server/public-data'
import { faqList, readJson } from '$lib/admin-draft'
import { deleteDraft, draftJson, loadDraft } from '$lib/server/drafts'
import { hydrateDraftFaqMedia, resolveFaqEntriesMedia } from '$lib/server/faq-media'

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const [live, draft] = await Promise.all([loadFaq(), loadDraft(database(true), 'faq')])
  const liveById = new Map(live.map((row) => [row.id, row]))
  const state = draft ? draftJson(draft.form, 'draft') : null
  const entries = Array.isArray(state)
    ? state.filter((item) => item && typeof item === 'object').map((item) => {
      const id = typeof item.id === 'string' ? item.id : null
      const liveRow = id ? liveById.get(id) : null
      return {
        id,
        title: String(item.title ?? ''),
        body: String(item.body ?? ''),
        media: hydrateDraftFaqMedia(item.media, liveRow?.media ?? []),
      }
    })
    : live.map(({ id, title, body, media }) => ({ id, title, body, media }))
  return { entries, live: live.length, savedAt: draft?.savedAt ?? null }
})

/** @type {import('./$types').Actions} */
export const actions = {
  // The whole list is one draft: edits, new questions, removals, media attachments and order are written together.
  save: mutation(async (data, db) => {
    const draft = faqList(readJson(data.get('draft'), 'faq'))
    const saved = checked(await db.from('faq').select('id, title, body, sort, media'))
    const rows = new Map(saved.map((row) => [row.id, row]))
    // Validate and verify all staged tickets/storage objects before mutating any FAQ rows.
    const prepared = await resolveFaqEntriesMedia(draft, rows, db)

    const kept = new Set(prepared.map(({ id }) => id))
    const gone = saved.filter(({ id }) => !kept.has(id)).map(({ id }) => id)
    if (gone.length) checked(await db.from('faq').delete().in('id', gone))
    for (const [index, { id, title, body, media }] of prepared.entries()) {
      const sort = (index + 1) * 1024
      const row = id ? rows.get(id) : null
      if (!row) {
        checked(await db.from('faq').insert({ title, body, sort, media }))
      } else if (
        row.title !== title ||
        row.body !== body ||
        row.sort !== sort ||
        JSON.stringify(row.media ?? []) !== JSON.stringify(media)
      ) {
        checked(await db.from('faq').update({ title, body, sort, media }).eq('id', row.id).select('id').single())
      }
    }
    // shortcut: replaced or removed published guide-media files stay in the bucket for cached pages; remove them once no cached page can reference them.
    await deleteDraft(db, 'faq')
  }),
}

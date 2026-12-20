import { error, isHttpError, json } from '@sveltejs/kit'
import { removePhotos } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { deleteDraft, draftJson, loadDraft, saveDraft, validKey } from '$lib/server/drafts'
import { discardStagedGuideMedia } from '$lib/server/faq-media'
import { photoPaths, readTicket, storeFiles } from '$lib/server/upload'

/** Photos uploaded for a draft that never got published. @param {FormData} form */
function draftUploads(form) {
  const draft = draftJson(form, 'draft')
  const images = draftJson(form, 'images')
  const tickets = [
    ...(Array.isArray(draft?.photos) ? draft.photos : []), ...(Array.isArray(draft?.variants) ? draft.variants : []),
  ].map((item) => item?.ticket).concat(images && typeof images === 'object' ? Object.values(images) : [])
  return tickets.flatMap((value) => {
    try {
      const ticket = readTicket(value, 'draft')
      return 'kind' in ticket ? storeFiles(ticket).map(({ path }) => path) : photoPaths(ticket)
    } catch { return [] }
  })
}

// Autosave and delete of admin drafts. Saving never touches what the web shows.
/** @type {import('./$types').RequestHandler} */
export async function POST({ request, url }) {
  if (request.headers.get('origin') !== url.origin) error(403, 'Asal permintaan tidak valid.')
  const raw = await request.text()
  if (raw.length > 300_000) error(413, 'Draf terlalu besar.')
  let data
  try { data = JSON.parse(raw) } catch { error(400, 'Permintaan tidak valid.') }
  const key = data?.key
  if (!validKey(key)) error(400, 'Draf tidak valid.')
  try {
    const db = database(true)
    if (data.discard === true) {
      const draft = await loadDraft(db, key)
      await deleteDraft(db, key)
      if (draft) {
        await removePhotos(db, draftUploads(draft.form))
        if (key === 'faq') {
          try {
            await discardStagedGuideMedia(db, draftJson(draft.form, 'draft'))
          } catch {
            // shortcut: the draft is already discarded; unclaimed files can be removed during storage maintenance.
            console.warn('FAQ draft discarded; media cleanup did not complete.')
          }
        }
      }
      // A product that was never published only lived in its draft: its uploads folder goes too.
      if (key.startsWith('product:')) {
        const id = key.slice(8)
        const exists = checked(await db.from('products').select('id').eq('id', id).maybeSingle())
        if (!exists) {
          const files = checked(await db.storage.from('photos').list(id, { limit: 100 }))
          await removePhotos(db, files.filter((file) => file.id).map((file) => `${id}/${file.name}`))
        }
      }
      return json({ deleted: true })
    }
    const entries = data.entries
    if (!Array.isArray(entries) || entries.length > 2000 ||
        !entries.every((entry) => Array.isArray(entry) && entry.length === 2 && entry.every((part) => typeof part === 'string'))) {
      error(400, 'Draf tidak valid.')
    }
    return json({ savedAt: await saveDraft(db, key, entries) })
  } catch (cause) {
    if (isHttpError(cause)) throw cause
    error(503, 'Draf gagal tersimpan. Coba lagi.')
  }
}

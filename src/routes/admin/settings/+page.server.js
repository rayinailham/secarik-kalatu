import { mutation, settingsFields } from '$lib/server/admin-data'
import { checked, database } from '$lib/server/db'
import { deleteDraft, loadDraft } from '$lib/server/drafts'
import { loadSettings, publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const [settings, draft] = await Promise.all([loadSettings(), loadDraft(database(true), 'settings')])
  if (draft) {
    for (const key of /** @type {(keyof typeof settings)[]} */ (['whatsapp', 'email', 'wa_template', 'instagram', 'tiktok'])) {
      const value = draft.form.get(key)
      if (typeof value === 'string') settings[key] = value
    }
  }
  return { settings, savedAt: draft?.savedAt ?? null }
})

/** @type {import('./$types').Actions} */
export const actions = {
  save: mutation(async (data, db) => {
    const fields = Object.entries(settingsFields(data))
    const current = checked(await db.from('settings').select('key, value').in('key', fields.map(([key]) => key)))
    const values = new Map(current.map(({ key, value }) => [key, value]))
    const changes = fields.filter(([key, value]) => values.get(key) !== value).map(([key, value]) => ({ key, value }))
    if (changes.length) checked(await db.from('settings').upsert(changes))
    await deleteDraft(db, 'settings')
  }),
}

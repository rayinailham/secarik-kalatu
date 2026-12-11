import { mutation, settingsFields } from '$lib/server/admin-data'
import { checked } from '$lib/server/db'
import { loadSettings, publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = async () => ({ settings: await publicRead(loadSettings) })

/** @type {import('./$types').Actions} */
export const actions = {
  default: mutation(async (data, db) => {
    const fields = Object.entries(settingsFields(data))
    const current = checked(await db.from('settings').select('key, value').in('key', fields.map(([key]) => key)))
    const values = new Map(current.map(({ key, value }) => [key, value]))
    const changes = fields.filter(([key, value]) => values.get(key) !== value).map(([key, value]) => ({ key, value }))
    if (changes.length) checked(await db.from('settings').upsert(changes))
  }),
}

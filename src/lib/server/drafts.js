// Admin drafts in the database: each admin page autosaves its form entries under one key until it is
// published (the page's save action) or deleted.
import { checked } from './db'
import { uuid } from './admin-data'

/** @param {unknown} key @returns {key is string} */
export const validKey = (key) => typeof key === 'string' &&
  (['catalog', 'faq', 'storefront', 'settings'].includes(key) || (key.startsWith('product:') && uuid.test(key.slice(8))))

/** @typedef {[string, string][]} Entries */

/** @param {import('./admin-data').DB} db @param {string} key */
export async function loadDraft(db, key) {
  const row = checked(await db.from('drafts').select('value, updated_at').eq('key', key).maybeSingle())
  if (!row) return null
  const form = new FormData()
  for (const [name, value] of /** @type {Entries} */ (row.value)) form.append(name, value)
  return { form, savedAt: /** @type {string} */ (row.updated_at) }
}

/** @param {import('./admin-data').DB} db @param {string} key @param {Entries} entries */
export async function saveDraft(db, key, entries) {
  return checked(await db.from('drafts').upsert({ key, value: entries, updated_at: new Date().toISOString() }).select('updated_at').single()).updated_at
}

/** @param {import('./admin-data').DB} db @param {string} key */
export async function deleteDraft(db, key) {
  checked(await db.from('drafts').delete().eq('key', key))
}

/** Lenient JSON for a draft field: drafts may be half-typed. @param {FormData} form @param {string} name */
export function draftJson(form, name) {
  try { return JSON.parse(String(form.get(name) ?? '')) } catch { return null }
}

/** Drafts of products that are not created yet, for the catalog. @param {import('./admin-data').DB} db @param {Set<string>} existing */
export async function newProductDrafts(db, existing) {
  const rows = checked(await db.from('drafts').select('key, value, updated_at').like('key', 'product:%'))
  /** @param {[string, string][]} entries @param {string} name */
  const get = (entries, name) => entries.find(([key]) => key === name)?.[1] ?? ''
  const ids = rows.map((row) => row.key.slice(8))
  return {
    drafted: new Set(ids.filter((id) => existing.has(id))),
    fresh: rows.filter((row) => !existing.has(row.key.slice(8)))
      .map((row) => ({ id: row.key.slice(8), name: `${get(row.value, 'name')} ${get(row.value, 'type')}`.trim(), savedAt: row.updated_at })),
  }
}

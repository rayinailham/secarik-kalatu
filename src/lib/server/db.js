import { createClient } from '@supabase/supabase-js'
import { env } from '$env/dynamic/public'
import { env as privateEnv } from '$env/dynamic/private'

/** @param {boolean} [admin] */
export function database(admin = false) {
  const key = admin ? privateEnv.SUPABASE_SECRET_KEY : env.PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!key) throw new Error('Supabase key missing')
  return createClient(env.PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  })
}

/** @template T @param {{ data: T, error: unknown }} result */
export function checked({ data, error }) {
  if (error) throw error
  return /** @type {NonNullable<T>} */ (data)
}

/** @param {string | null | undefined} path */
export function photoUrl(path) {
  if (!path) return null
  if (path.startsWith('/')) return path
  return `${env.PUBLIC_SUPABASE_URL}/storage/v1/object/public/photos/${path.split('/').map(encodeURIComponent).join('/')}`
}

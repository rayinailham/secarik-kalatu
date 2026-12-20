import { randomUUID } from 'node:crypto'
import { error, isHttpError, json } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { GUIDE_MEDIA_BUCKET, validateGuideMediaUploadSpec } from '$lib/faq-media'
import { COOKIE, verifySession } from '$lib/server/auth'
import { checked, database } from '$lib/server/db'
import { signGuideMediaTicket } from '$lib/server/faq-media'

// Signs direct-upload URLs for How To Order guide photos/videos; media bytes go straight to Supabase Storage.
/** @type {import('./$types').RequestHandler} */
export async function POST({ request, url, cookies }) {
  if (request.headers.get('origin') !== url.origin) error(403, 'Asal permintaan tidak valid.')
  if (!verifySession(env.SESSION_SECRET, cookies.get(COOKIE))) error(401, 'Sesi berakhir. Masuk lagi.')

  const raw = await request.text()
  if (raw.length > 2000) error(400, 'Permintaan terlalu besar.')
  let data
  try {
    data = JSON.parse(raw)
  } catch {
    error(400, 'Permintaan tidak valid.')
  }

  const spec = validateGuideMediaUploadSpec({
    mime: data?.mime,
    size: data?.size,
    width: data?.width ?? null,
    height: data?.height ?? null,
  })
  if (spec.ok === false) error(400, spec.message)

  try {
    const id = randomUUID()
    const path = `guide/${id}.${spec.ext}`
    const expiry = Date.now() + 60 * 24 * 60 * 60 * 1000
    const ticket = signGuideMediaTicket({
      id,
      path,
      kind: spec.kind,
      mime: spec.mime,
      size: spec.size,
      width: spec.width,
      height: spec.height,
      expiry,
    })
    const db = database(true)
    const { signedUrl } = checked(await db.storage.from(GUIDE_MEDIA_BUCKET).createSignedUploadUrl(path))
    return json({
      id,
      ticket,
      uploadUrl: signedUrl,
      kind: spec.kind,
      mime: spec.mime,
      size: spec.size,
      width: spec.width,
      height: spec.height,
    })
  } catch (cause) {
    if (isHttpError(cause)) throw cause
    error(503, 'Media gagal disiapkan. Coba lagi.')
  }
}

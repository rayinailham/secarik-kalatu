import { error } from '@sveltejs/kit'
import { env } from '$env/dynamic/private'
import { equalText } from '$lib/server/auth'
import { checked, database } from '$lib/server/db'
import { publicRead } from '$lib/server/public-data'

/** @type {import('./$types').RequestHandler} */
export async function GET({ request }) {
  if (!env.CRON_SECRET || !equalText(request.headers.get('authorization') ?? '', `Bearer ${env.CRON_SECRET}`)) {
    error(401, 'Unauthorized')
  }
  await publicRead(async () => checked(await database().from('settings').select('key').limit(1)))
  return new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } })
}

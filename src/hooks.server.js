import { env } from '$env/dynamic/private'
import { redirect } from '@sveltejs/kit'
import { COOKIE, verifySession } from '$lib/server/auth'

/** @type {import('@sveltejs/kit').Handle} */
export async function handle({ event, resolve }) {
  const route = event.route.id ?? event.url.pathname
  if (route !== '/admin' && !route.startsWith('/admin/')) return resolve(event)

  event.setHeaders({
    'cache-control': 'private, no-store',
    'x-robots-tag': 'noindex, nofollow',
  })
  const loggedIn = verifySession(env.SESSION_SECRET, event.cookies.get(COOKIE))
  if (route === '/admin/login') {
    if (loggedIn && event.request.method === 'GET') redirect(303, '/admin')
    return resolve(event)
  }
  if (!loggedIn) {
    if (route.startsWith('/admin/api/')) {
      return new Response(null, { status: 401, headers: { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' } })
    }
    redirect(303, '/admin/login')
  }
  return resolve(event)
}

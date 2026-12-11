import { redirect } from '@sveltejs/kit'
import { COOKIE } from '$lib/server/auth'

/** @type {import('./$types').RequestHandler} */
export function POST({ cookies }) {
  cookies.delete(COOKIE, { path: '/admin' })
  redirect(303, '/admin/login')
}

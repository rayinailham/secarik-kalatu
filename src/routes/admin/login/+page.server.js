import { env } from '$env/dynamic/private'
import { fail, redirect } from '@sveltejs/kit'
import { COOKIE, SESSION_SECONDS, equalText, signSession, verifyPassword } from '$lib/server/auth'

const windowMs = 15 * 60 * 1000
// shortcut: per-instance best effort, use a shared limiter if login traffic needs a global limit.
const attempts = new Map()

/** @type {import('./$types').Actions} */
export const actions = {
  default: async ({ request, getClientAddress, cookies, url }) => {
    const start = Date.now()
    const data = await request.formData()
    const username = String(data.get('username') ?? '')
    const password = String(data.get('password') ?? '')
    const ip = getClientAddress()
    const entry = attempts.get(ip)
    if (entry?.until <= start) attempts.delete(ip)
    if (attempts.size >= 4096) {
      for (const [address, attempt] of attempts) if (attempt.until <= start) attempts.delete(address)
    }
    const live = attempts.get(ip)
    const limited = live ? live.count >= 5 : attempts.size >= 4096
    if (!limited) {
      const userOk = equalText(username, env.ADMIN_USERNAME ?? '')
      const passwordOk = verifyPassword(password, env.ADMIN_PASSWORD_HASH ?? '')
      if (userOk && passwordOk && env.ADMIN_USERNAME && env.SESSION_SECRET) {
        attempts.delete(ip)
        cookies.set(COOKIE, signSession(env.SESSION_SECRET), {
          path: '/admin', httpOnly: true, sameSite: 'strict', maxAge: SESSION_SECONDS,
          secure: !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname),
        })
        redirect(303, '/admin')
      }
      attempts.set(ip, { count: (live?.count ?? 0) + 1, until: live?.until ?? start + windowMs })
    }
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, 600 - (Date.now() - start))))
    return fail(limited ? 429 : 400, {
      message: limited ? 'Terlalu banyak percobaan. Coba lagi dalam 15 menit.' : 'Nama pengguna atau kata sandi salah.',
    })
  },
}

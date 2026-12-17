import { randomUUID } from 'node:crypto'
import { redirect } from '@sveltejs/kit'

// A new product starts as a draft on its own editor page; it is created when it is published.
/** @type {import('./$types').PageServerLoad} */
export const load = () => redirect(303, `/admin/products/${randomUUID()}?baru`)

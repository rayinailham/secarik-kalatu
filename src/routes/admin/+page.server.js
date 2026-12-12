import { listProducts } from '$lib/server/admin-data'
import { database } from '$lib/server/db'
import { publicRead } from '$lib/server/public-data'

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => ({ products: await listProducts(database(true)) }))

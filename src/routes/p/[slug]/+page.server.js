import { error } from '@sveltejs/kit'
import { loadProducts, loadSettings, loadStorefront, publicRead } from '$lib/server/public-data'

export const config = { isr: { expiration: 60 } }

/** @type {import('./$types').PageServerLoad} */
export async function load({ params }) {
  const [product] = await publicRead(() => loadProducts(params.slug))
  if (!product) error(404, 'Produk tidak ditemukan')
  const [settings, storefront] = await publicRead(() => Promise.all([loadSettings(), loadStorefront()]))
  return { product, settings, storefront }
}

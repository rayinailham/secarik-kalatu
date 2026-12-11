import { error } from '@sveltejs/kit'
import { getProduct } from '$lib/data/products'

/** @type {import('./$types').PageServerLoad} */
export function load({ params }) {
  const product = getProduct(params.slug)
  if (!product) error(404, 'Produk tidak ditemukan')
  return { product }
}

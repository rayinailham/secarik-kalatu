import { loadFaq, loadProducts, loadSettings, loadStorefront, partitionFaq, publicRead } from '$lib/server/public-data'

export const config = { isr: { expiration: 60 } }

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const [products, faqRows, settings, storefront] = await Promise.all([loadProducts(), loadFaq(), loadSettings(), loadStorefront()])
  const { remaining: faq } = partitionFaq(faqRows, settings)
  return { products, faq, settings, storefront }
})

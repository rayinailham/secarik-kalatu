import { loadFaq, loadSettings, loadStorefront, partitionFaq, publicRead } from '$lib/server/public-data'

export const config = { isr: { expiration: 60 } }

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const [faqRows, settings, storefront] = await Promise.all([loadFaq(), loadSettings(), loadStorefront()])
  const { guide } = partitionFaq(faqRows, settings)
  return { guide, settings, storefront }
})

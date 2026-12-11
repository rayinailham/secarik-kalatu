import { faqContacts, loadFaq, loadProducts, loadSettings, publicRead } from '$lib/server/public-data'

export const config = { isr: { expiration: 60 } }

/** @type {import('./$types').PageServerLoad} */
export const load = () => publicRead(async () => {
  const [products, faq, settings] = await Promise.all([loadProducts(), loadFaq(), loadSettings()])
  return { products, faq: faq.map((entry) => ({ ...entry, body: faqContacts(entry.body, settings) })), settings }
})

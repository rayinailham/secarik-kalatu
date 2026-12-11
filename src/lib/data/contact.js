// Single source for contact + social links (Google Docs tab "FAQs" → Contact Us).
// Ordering is WhatsApp-only: no marketplace links.

export const WA_NUMBER = '6281223520579'
export const WA_DISPLAY = '+62 812 2352 0579'
export const EMAIL = 'secarikalatu@gmail.com'
export const LOCATION = 'Kabupaten Jombang, Jawa Timur, Indonesia'

export const waLink = (text = 'hai kak!') =>
  `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`

// Message template from the designer's Canva note (page 2, variant preview).
export const waVariantLink = (product, variant) =>
  waLink(`hai kak! aku tertarik dengan ${product} varian ${variant}, masih available kah? thank you!`)

export const SOCIALS = [
  { id: 'whatsapp', label: 'WhatsApp', href: waLink() },
  { id: 'tiktok', label: 'TikTok', href: 'https://www.tiktok.com/@secarik.kalatu' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/secarik.kalatu/' },
]

export const storefrontDefaults = {
  tagline: 'for a little more life',
  lede: 'upcycling leftover fabrics into your next little treasure',
  pillar1: 'slow-made', pillar2: 'upcycled', pillar3: 'less-waste',
  heroAlt: 'Tumpukan kain sisa produksi berwarna krem, hijau, dan abu-abu',
  productsHeading: 'Products', productsIntro: '', catalogHeading: 'Catalog', faqHeading: 'FAQs', catalogIntro: '',
  showHighlights: true,
  footerEyebrow: 'Ikuti perjalanan kami',
  newsletter: 'Kirim email untuk ikut menerima kabar tentang rilisan terbatas dan catatan studio.',
  studioName: 'Kalatu', studioLocation: 'Kabupaten Jombang, Jawa Timur', studioTagline: 'Slow-made & upcycled',
  footerAlt: '',
  title: 'secarik.kalatu | Book Accessories & Tas dari Kain Sisa, Slow-made di Jombang',
  description: 'secarik.kalatu by Kalatu: upcycling leftover fabrics into your next little treasure. Book sleeves, book pouch, book band, dan tas dari kain sisa produksi. Slow-made, upcycled, less-waste. Pesan lewat WhatsApp.',
  socialTitle: 'secarik.kalatu | for a little more life',
  socialDescription: 'Upcycling leftover fabrics into your next little treasure. Slow-made di Jombang, Jawa Timur.',
  socialAlt: 'Tumpukan kain sisa produksi berwarna krem, hijau, dan abu-abu',
}

/** @type {{ id: string, title: string, image?: keyof typeof storefrontImages, fields: [keyof typeof storefrontDefaults, string, number, boolean?][] }[]} */
export const storefrontSections = [
  { id: 'hero', title: 'Hero', image: 'hero', fields: [
    ['tagline', 'Tagline', 100], ['lede', 'Deskripsi singkat', 200],
    ['pillar1', 'Pilar 1', 32], ['pillar2', 'Pilar 2', 32], ['pillar3', 'Pilar 3', 32],
    ['heroAlt', 'Teks alternatif foto hero', 200],
  ] },
  { id: 'catalog', title: 'Judul bagian', fields: [
    ['productsHeading', 'Judul carousel', 60], ['productsIntro', 'Pengantar carousel', 260, true], ['catalogHeading', 'Judul katalog', 60],
    ['faqHeading', 'Judul FAQ (pembaca layar)', 60], ['catalogIntro', 'Pengantar katalog', 260, true],
  ] },
  { id: 'highlights', title: 'Sorotan', fields: [] },
  { id: 'footer', title: 'Footer', image: 'footer', fields: [
    ['footerEyebrow', 'Judul newsletter', 80], ['newsletter', 'Deskripsi newsletter', 300],
    ['studioName', 'Nama studio', 80], ['studioLocation', 'Lokasi studio', 100],
    ['studioTagline', 'Tagline studio', 100], ['footerAlt', 'Teks alternatif foto footer', 200, true],
  ] },
  { id: '', title: 'SEO', image: 'og', fields: [
    ['title', 'Judul halaman', 100], ['description', 'Deskripsi halaman', 300],
    ['socialTitle', 'Judul saat dibagikan', 100], ['socialDescription', 'Deskripsi saat dibagikan', 300],
    ['socialAlt', 'Teks alternatif gambar sosial', 200],
  ] },
]

export const storefrontImages = {
  hero: [900, 1800, 2560],
  footer: [1200],
  og: [1200],
}

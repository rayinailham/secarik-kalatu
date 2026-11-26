# secarik.kalatu

Landing page + katalog untuk **secarik.kalatu** by Kalatu: *upcycling leftover fabrics into your next little treasure.* Book accessories & tas dari kain sisa produksi, slow-made di Kabupaten Jombang, Jawa Timur. Pemesanan lewat WhatsApp.

Live (`main`): <https://secarik-kalatu.vercel.app>

## Stack

- **Vue 3** (`<script setup>`), **Vite 6**, **GSAP** (intro + hero), **Lenis** (smooth scroll)
- Vanilla CSS, token di `src/styles/global.css`
- Font **Essays 1743** (John Stracke, OFL/LGPL) self-host di `public/fonts/`, file WOFF resmi tanpa modifikasi
- Tanpa router: detail produk pakai hash route `#/p/<slug>` (`src/composables/useHashRoute.js`), chunk terpisah

## Struktur

```
src/
  App.vue                      # landing ↔ detail produk (hash route)
  data/
    products.js                # 7 produk, varian, size chart
    contact.js                 # nomor WA, link WA (umum + per varian), sosial
    hero.js                    # src/srcset hero (dipakai Intro + Hero, satu decode)
  components/
    IntroSection.vue           # intro ring → foto hero full-bleed
    HeroSection.vue
    ProductsHighlight.vue      # carousel infinite
    CatalogGrid.vue            # grid 2 kolom
    ProductDetail.vue          # galeri, size chart, available pieces
    VariantPreview.vue         # <dialog> preview varian + "I want this!" ke WA
    FaqAccordion.vue           # How To Order, Stock, Packaging, Contact
    ProductPhoto.vue           # foto atau tile "foto menyusul"
    SocialLinks.vue, SiteFooter.vue, CustomScrollbar.vue
docs/redesign/                 # spec redesign v2 (PLAN.md), screenshot Canva, aset sumber (tidak di-deploy)
```

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
npm run preview
```

## Konten

- Produk, varian, foto, size chart: `src/data/products.js`. Size chart baru tampil kalau semua angkanya terisi.
- Produk/varian tanpa foto otomatis tampil "foto menyusul". Jangan pakai foto produk lain sebagai pengganti.

## Deploy

Vercel Git integration: push ke `main` = production. Kerja di `develop`, merge ke `main` kalau sudah siap.

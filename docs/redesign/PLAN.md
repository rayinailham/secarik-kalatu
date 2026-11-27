# Redesign v2 — secarik.kalatu

Branch `develop` (dari `main` @ 649cf45). `main` = production (Vercel auto-deploy) → jangan merge/push tanpa izin owner.
Baca file ini dulu tiap sesi baru / setelah compact. Update checklist + "Status" saja, jangan tambah log.

**Status (2026-11-27):** P0–P9 selesai di `develop`. Sisa: konten dari desainer (lihat Open questions #7).

## Sumber
- Canva (desainer: Sifa, mode komentar): https://canva.link/4rdatrfjhutp3o7 — 5 page. Screenshot: `canva/`
- Google Docs "website description" (tab FAQs + Products Description): https://docs.google.com/document/d/1cF7arDLOCp_nLrKb9nciIoNijxWi2X-WsHSZgTsn7M8/edit
- Asset Canva: `assets/` — `logo-kalatu.png` (566×799, banyak whitespace → trim), `hero-photo.jpg` (1800×2400, Canva crop ke landscape), `variant-preview-example.jpg` (contoh page 5), `doodle-flower.png`

## Keputusan terkunci (owner)
- Font, warna, logo **ikut Canva**.
- **Intro animation tetap** (`IntroSection.vue`). Hanya ganti gambar akhirnya ke hero baru + samakan filter/veil supaya hand-off tetap mulus.

## Design tokens (dari DOM Canva)
- Font: **Essays 1743** (semua teks). Self-host woff2 dari sumber resmi (bukan CDN Canva); lisensi dicek di P1.
- Teks: `#735E58` (coklat hangat). Logo: `#B36F2D` (tembaga). Background: `#FFFFFF`.
- Tabel teal `#00C4CC` di Canva = default Canva, bukan brand → pakai tone brand.
- Ikon hero/footer: WhatsApp, TikTok, Instagram (garis hitam di Canva).

## Struktur baru (Canva page 1)
1. **Hero** — foto kain full-bleed, logo Kalatu di atas, "for a little more life" (italic), "upcycling leftover fabrics into your next little treasure", "slow-made | upcycled | less-waste", ikon WA/TikTok/IG.
2. **Products** — highlight carousel *infinite scroll*, 3 kartu + panah ‹ ›.
3. **Catalog** — grid 2 kolom, item ganjil terakhir di tengah. 7 produk: Porta Book Pouch, Pusta Book Sleeves, Pikat Book Band, Tulo Groceries Bag, Olala Crochet Bag, Alita Hand Bag, Emmy Embroidered Mirror Charm. Klik → detail.
4. **Accordion** — How To Order · Stock Availability · Packaging · Contact Us (isi dari tab FAQs).
5. **Footer** — "slow-made | upcycled | less-waste" + ikon.

## Halaman detail produk (Canva page 2–5)
- Galeri foto (‹ ›) + nama + bullet EN.
- "Size Chart" (collapsible, kolom: size · Product Size (up to) · Book Fit) — **tidak semua produk** (Olala tanpa).
- "Available Pieces" — grid varian: nama + size (mis. "Mata, size S").
- Klik varian → foto zoom full-page, background blur, tombol WA "I want this!" →
  `https://wa.me/6281223520579?text=` + encode(`hai kak! aku tertarik dengan {Produk} varian {Varian}, masih available kah? thank you!`)

## Data (rencana `src/data/products.js`)
`{ slug, name, type, descId, bullets[], sizes[], sizeChart?: [{size, product, bookFit}], photos[], variants: [{name, sizes[], photo}] }`
Deskripsi ID dari tab Products Description; bullet EN dari Canva. Konten belum ada → placeholder pakai foto lama di `public/`.

## Fase
- [x] P0 — branch, asset, screenshot, plan
- [x] P1 — tokens: Essays 1743 self-host, warna, logo (trim → webp), buang Google Fonts lama
- [x] P2 — hero baru + intro pakai hero baru (cek hand-off tetap mulus @165 Hz)
- [x] P3 — `products.js` (7 produk)
- [x] P4 — Products carousel infinite
- [x] P5 — Catalog grid 2 kolom
- [x] P6 — detail produk + preview varian + link WA
- [x] P7 — accordion FAQ
- [x] P8 — footer; hapus section lama; update `index.html` (SEO, JSON-LD, lokasi), README
- [x] P9 — QA: `npm run build`, mobile/desktop, keyboard/a11y, perf intro, antislop gate

## Keputusan owner (2026-11-27)
- Lokasi ikut doc: Kabupaten Jombang. Order cuma lewat WhatsApp, link Tokopedia/Shopee dibuang (ikon tetap WA/TikTok/IG sesuai Canva).
- Section lama dihapus. Detail produk = hash route `#/p/<slug>` (tanpa dependency, chunk terpisah). Logo = Kalatu (brand induk).
- Shipping Note masuk accordion How To Order (default, belum dikonfirmasi).
- Footer: versi lama dipertahankan (kolom Pesan = WhatsApp/Email, Studio 1 baris), tanpa janji diskon. Nama produk di Products/Catalog 1 baris.
- Kerja: supervisor (Claude) delegasi edit kecil via `hx` ke Codex `gpt-6-luna` / agy `gemini-4-hydrogen-*`, lalu review + commit/push ke `develop` saja.

## Catatan teknis
- Hero: foto `public/hero-fabric-{1200,1800}.webp` (sumber Canva 1800×2400, minta resolusi asli ke desainer). Veil putih + halo `text-shadow` → kontras teks di bawah glyph ≥4.8:1 (p10).
- Produk tanpa foto asli → tile "foto menyusul" (`ProductPhoto.vue`), bukan foto produk lain. Size chart disembunyikan sampai angkanya terisi.
- FPS (headed Chrome, RTX 3060, 2560×1440@165, build prod): scroll 0–1% miss vsync (main lama 8–10%, max 115 ms); intro setara main (miss 1-vsync sporadis = noise).

- Scroll motion = gaya production lama (owner lebih suka daripada tirai/per-huruf): elemen utuh fade dari transparan + drift kecil, `power2.out` 1.2–1.6 s (judul y18, kartu carousel x-60, catalog/varian per baris y24, foto footer y24). Trigger IntersectionObserver sekali (`useScrollMotion.js`), elemen yang sudah terlihat tidak disembunyikan, reduced-motion = statis. Panah carousel glide `power3.inOut`, FAQ `::details-content` (Chromium saja). FPS (skill `web-fps-check`): baru ≤ sebelum animasi, jauh di bawah main lama (max 30 ms vs 218 ms).
- Favicon: huruf K dari logo Kalatu di tile putih (`favicon.ico` 16/32/48, `favicon-32.png`, `apple-touch-icon.png`).

## Open questions (sisa)
7. Konten dari desainer: foto produk/varian, angka size chart, daftar varian + stok, bullet EN untuk Pikat/Tulo/Alita/Emmy, grid final mobile, UX "how to adopt".

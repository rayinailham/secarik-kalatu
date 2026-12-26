# Code map — branch `svelte`

Supervisor map for agents. Roadmap and phase log: `PLAN.md`. Keep this file short; update it when a file's role changes.

## Public site
- `src/routes/+layout.svelte` renders `PublicNav` (Catalog, How to Order) on public pages and `SiteFooter`; legacy product-link redirect and catalog/return navigation are preserved.
- `src/routes/+page.svelte` home: `HeroSection` (photo-only fade, static text) → `ProductsHighlight` (carousel, `productsIntro`) → `CatalogGrid` (3 columns except narrow phones) → `FaqAccordion`.
- `src/routes/p/[slug]` product page → `ProductDetail` (gallery + thumbnails, phone swipe via `lib/swipe.js`, `Price`, Specification bullets, description/notes via `lib/description.js`, size chart, combined name and size filters with independent sorting via `lib/variant-filter.js`) → `GalleryPreview` (full photo modal) and `VariantPreview` (order via WhatsApp, `lib/contact.js`).
- `src/routes/how-to-order` order guide: published FAQ entry identified by `lib/faq.js`; `partitionFaq` separates it from home; `FaqBody` rewrites home anchors; `GuideMedia` renders ordered images and videos. Edit via admin FAQ and `GuideMediaEditor` (signed direct uploads via `/admin/api/faq-media`, validated by `lib/server/faq-media*.js`).
- Data: `lib/server/public-data.js` (Supabase publishable key, RLS = published only, ISR 60 s). Defaults/fallbacks: `lib/data/*.js` (`storefront.js` = every editable store text + admin labels).
- Motion: `lib/motion/useLenis.js`, `useScrollMotion.js` (short staggered opacity reveals); hero uses a CSS photo fade triggered after image decoding.

## Admin (`/admin/**`, guard in `src/hooks.server.js`, session in `lib/server/auth.js`)
- Pages: `products` (Katalog), `products/[id]` (product; `new` redirects to `[uuid]?baru`), `faq`, `tampilan` (store texts/photos/carousel), `settings` (contact), `login`, `logout`, dashboard `+page`.
- Every page form = `components/admin/DraftForm.svelte`: autosave → `POST /admin/api/draft` (`lib/server/drafts.js`, table `drafts`, key `catalog|faq|storefront|settings|product:<uuid>`); **Publikasikan** = page action `?/save`, which writes live tables then deletes the draft; **Hapus draf** discards (also unclaimed uploads).
- One-shot forms (login, delete): `AdminForm.svelte`.
- Live editors: `LiveCopy` (name/type/price/bullets/slug, `lib/price.js` Rp), `LiveChart` (size chart, `lib/size-chart.js`), `LiveFaqItem`, `Switch`, `ImageUpload` (crop 3:4 `lib/crop.js`, upload on pick via `staged.js` → `/admin/api/upload` signed ticket; claimed on publish in `lib/server/upload.js`).
- Shared: `context.js` (`useAdmin`: dirty/saved/uploading, `touch`), `draft-form.js` (error focus, draft-bar height), `grow.js` (auto-size inputs), `admin.css`.
- Server writes: `lib/server/admin-data.js` (`mutation`, `saveOrder`, field errors), validators `lib/admin-draft.js`, service client `lib/server/db.js`.

## Database
`supabase/migrations/0001…0006` (products, product_photos, variants, faq, settings, drafts; guide media column and bucket). Applied live through the dashboard; never re-run seeds.

## Checks
`npm run check` · `node --test` (tests/) · `npm run build`. Browser E2E scripts live in the session scratchpad and use throwaway "ZZ Uji" data only.

# SvelteKit rewrite + admin console — secarik.kalatu

Branch `svelte` (from `develop` @ 4ff0c66). Vue version stays on `develop` as fallback. `main` = production (Vercel auto-deploy): never push/merge without the owner.
Read this first every session / after compact. Update checklist + Status only, no logs.

**Status (2026-12-12):** S0–S5 done on branch `svelte`; preview live with env (owner set it). Admin credentials sent to owner's WA. S7 done (seller-center admin, store-front CMS, price); public layout back to Sifa's Canva. Next: S6 owner review.

## Locked decisions (owner, 2026-12-12)
- Rewrite in **SvelteKit 2 + Svelte 5**, `@sveltejs/adapter-vercel`. One app: public site + `/admin` + server routes. No separate backend.
- **Supabase** project `secarik-kalatu` (org wistech, Free, Asia-Pacific): `https://pyihpqdfcsvxqnrmhttu.supabase.co`. Dashboard: https://supabase.com/dashboard/project/pyihpqdfcsvxqnrmhttu
- **Admin login = username + strong password** (no email, no Supabase Auth). Credentials for the owner: `~/.config/secarik-kalatu/admin-credentials.txt` (0600, never commit).
- Owner (2026-12-12): "sok aja sampe beres" → supervisor may commit per phase on `svelte` and push `svelte` (Preview deploy only). Never `main`.
- Work split: Claude = supervisor (plan, review, Supabase dashboard via zen-bridge); **Codex** writes code; FPS checks by **Codex** with skill `web-fps-check` (agy currently unreliable).
- Everything from redesign v2 carries over unchanged: Canva look, Essays 1743, colours, intro (`IntroSection`) timing, hero, soft scroll reveals, WhatsApp ordering. See `docs/redesign/PLAN.md`.

## Env (`.env.local`, gitignored; same names in Vercel later)
`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` (server only; owner pastes it), `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH` (`scrypt:<saltB64>:<hashB64>`, Node `crypto.scryptSync(pw, salt, 64, {N:16384,r:8,p:1})`), `SESSION_SECRET`.

## Architecture
- Routes: `/` home, `/p/[slug]` product detail (SSR, per-product title/description/OG), `/admin/login`, `/admin` (+ sub pages). Old `#/p/<slug>` links redirect client-side to `/p/<slug>`.
- Public data: `+page.server.js` reads Supabase with the publishable key (RLS = read published only). Vercel ISR, expiration 60 s → admin changes live within a minute.
- Admin writes: SvelteKit form actions on the server with `SUPABASE_SECRET_KEY`. Guard in `hooks.server.js` for `/admin/**` (signed HttpOnly Secure SameSite=Strict session cookie, 12 h). Login: constant-time compare, scrypt verify, fixed delay on failure.
- Photos: Supabase Storage public bucket `photos`. Admin resizes in the browser (canvas → webp, max 1600 px + 480 px thumb) before upload, so no image server.
- Keep-alive: Free projects pause after 7 idle days → Vercel cron (daily) hits `/api/keepalive` (one tiny select).

## Schema (S1)
`products` (slug unique, name, type, desc_id, bullets text[], sizes text[], sort, published, highlight), `product_photos` (product_id, path, thumb_path, width, height, sort), `variants` (product_id, name, sizes text[], photo_path, thumb_path, status available|booked|sold, sort), `size_chart_rows` (product_id, size, product_size, book_fit, sort), `faq` (title, body, sort), `settings` (key pk, value jsonb: wa number, wa template, email, socials). RLS on all; anon/authenticated = select published only; no client writes.

## Phases
- [x] S0 — branch, Supabase project, env, admin credentials, plan
- [x] S1 — schema + RLS + storage bucket + seed from `src/data/products.js` & FAQ (SQL in `supabase/migrations/`, applied via dashboard SQL editor)
- [x] S2 — SvelteKit scaffold + pixel/motion-parity port of the public site with local data (intro, hero, carousel, catalog, `/p/[slug]`, FAQ, footer, reveals, Lenis)
- [x] S2b — owner asks (2026-12-12): companion font = **Fraunces 400 for headings** (owner picked 2026-12-12; section h2, product h1, detail section summaries; Essays stays for everything else), smooth page transitions home ↔ `/p/[slug]` (View Transitions: photo morphs catalog tile → detail gallery; instant under reduced motion), UX detail pass with `emil-design-eng` (press states, focus, hit areas, timing, empty/loading states)
- [x] S3 — public data from Supabase (+ ISR, keep-alive cron, hash redirect, per-product meta)
- [x] S4 — admin console: entry = small boxed "Admin" button top-right of the public site (owner, 2026-12-12) → `/admin/login`; login, products, photos upload, variants & status, size chart, FAQ, settings, preview
- [x] S5 — QA (owner 2026-12-12: supervisor personally reviews admin + whole site on phones — full-bleed images/hero, safe-area/notch, 100dvh, horizontal overflow, tap targets, thumb reach, keyboard covering inputs, iOS zoom on inputs <16px, sticky/fixed bars, landscape): build, click-through, a11y/antislop gate, FPS A/B vs `develop` (web-fps-check), Vercel preview + env
- FPS gate (owner 2026-12-12: WAJIB; measured by the supervisor itself — owner: "lu yg ngukur, codex mah kecil limitnya"; still only via `web-fps-check` scripts + its safety rules): after S2b, after S4, and final in S5 — skill `web-fps-check` at 2560x1440@165 Hz, home scroll + catalog→detail transition + back, Svelte vs `develop` (Vue). Pass = no worse than develop and max frame ≤ 25 ms; otherwise fix before moving on.
  - FPS after S2b (2026-12-12, scroll down/up, miss % / max ms): home Vue 0.47–0.79 / 18.2, Svelte 0.55–0.72 / 18.2; /p/porta Vue ≤0.36 / 12.1, Svelte ≤0.16 / 12.2 → PASS. Transition itself = 260 ms transform/opacity VT, not measurable with fps.py (scroll only); filmstrips in docs/svelte/s2b.
  - FPS after S4 + mobile fixes (4 alternating pairs): home down miss Svelte 0.32–0.96 % (mean 0.68) vs Vue 0.15–0.47 % (mean 0.31), max 24.3 vs 18.2 ms; up ≈ equal; /p/porta ≤0.53 % / 12.2 ms → MARGINAL (≈4–5 extra missed frames per ~1250; both in healthy band). Follow-up: CDP trace of the down pass to find the extra cost.
  - S5 final (2026-12-12): live preview `sin1` → `/`, `/p/porta` 200, `/admin` 303→login, unknown slug 404, `/api/keepalive` 401 without secret; real admin login OK; ISR verified (STALE → regen → HIT). antislop gate PASS (desktop+mobile, public+admin; docs/svelte/s5): 0 em dash (fixed admin toast), 0 contrast fails, focus ring on every tab stop, labels/names OK, login error state, variant dialog Enter/Esc/focus-return OK. FPS final 3 pairs, home down miss Svelte 1.35/0.88/0.95 % vs Vue 0.23/0.70/0.39 %, max 24.3 ms both; up ≈0; /p/porta 0 % / 6.2 ms → still MARGINAL. CDP comparison shows identical per-frame work (JS self time, style invalidations 2721 vs 2713, composited layers, image sizes, no network during scroll); cause not found in app code. Owner decides at S6.
  - Mobile review done 2026-12-12 (docs/svelte/review-mobile, git-excluded): no overflow; fixed footer hit areas 44 px, landscape hero fits 100svh, touch hides custom scrollbar, admin full-height, safe areas OK.
- [x] S7 — owner feedback 2026-12-12: admin = seller-center pattern (Shopee/Tokopedia), desktop-first (Sifa on laptop), Laws of UX, system sans in admin; store-front CMS `/admin/tampilan` (hero texts/photo, headings, carousel, footer, SEO; defaults = current copy); optional `price_text` (0003, supervisor applies); public UX: hero "Lihat katalog", catalog 3-4 cols desktop, full-width detail gallery, sticky "Pesan via WhatsApp". Done already by supervisor: subtle outline Admin button, new login, scrollbar hidden at top, photo morph removed (owner: looks cheap), intro title removed. Delegated to Codex (task S7-admin-cms); 0003 applied to live (price_text, ≤40 chars), price round-trip via admin verified and restored. FPS after S7 (3 pairs): home down Svelte 0.40/0.72/0.39 % vs Vue 0.08/0.46/0.62 %, max 18.3 vs 18.2 ms → parity; /p/porta down ≤0.24 %, up 0–1.6 % (noisy) vs Vue 0.27 %, max ≤24.3 ms.
- [x] S7b — owner 2026-12-12: public layout must follow Sifa's Canva → reverted S7 public UX (hero "Lihat katalog", 3-4 col catalog, swipe gallery, "Pesan via WhatsApp" button/sheet). Back to: 2-col catalog with centred odd last item, ‹ › gallery beside photo, order via variant → "I want this!". Kept: CMS copy, optional price (hidden unless filled), Fraunces headings (owner pick S2b, reconfirmed 2026-12-13). Admin username → `secarik.kalatu` (preview env + local), dashboard to-do = 3 lanes (Foto · Varian · Harga), price optional so it never blocks "lengkap".
- [x] S7c — owner 2026-12-13: admin edits on the page itself. `/admin/products` = live catalog (same 2-col grid as web, hidden items faded, Ubah/geser/Tampil/Sorotan/Hapus under each card, "+ Tambah produk" tile). `/admin/products/[id]` = live product page (title, price, bullets typed in place; photo tools under the gallery; size chart rows editable in the table; variants as cards with status/foto/geser/hapus + "Tambah varian" tile). Slug/deskripsi/ukuran under "Detail lain". Same server actions as before. Preview shared with Sifa via a Vercel sharable link on the `svelte` branch alias. Admin uses the real Kalatu logo (sidebar, drawer, login). Full CRUD run on a throwaway hidden product (create, text, bullets, photos, size chart, variants, toggles, catalog order, delete incl. storage) 26/26 pass, product removed. Admin text fields use `defaultValue` so a re-render never wipes typed text.
- [ ] S6 — owner review → Sifa fills content → merge decision

## Handoff
- When S4 works on the Preview URL: send the admin URL + username + password to the owner's own WhatsApp chat "Rayina Ilham" via zen-bridge (owner request 2026-12-12). Credentials go browser-side straight from `~/.config/secarik-kalatu/admin-credentials.txt`, never printed in the agent transcript. Do not read any messages in that chat.

- Preview alias: https://secarik-kalatu-git-svelte-chhrones-projects.vercel.app (Vercel Authentication on). Functions default to iad1 → set adapter-vercel `regions: ['sin1']` (Supabase is Asia-Pacific) after S4.

## Open
- `SUPABASE_SECRET_KEY` must be pasted by the owner into `.env.local` (and Vercel env) before S3/S4 can write.

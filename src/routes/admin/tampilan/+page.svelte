<script>
// Storefront copy edited on a drawing of the home page: every text sits where the web shows it.
// Texts, highlight switches and new photos wait in the browser until Simpan.
import { untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import Switch from '$lib/components/admin/Switch.svelte'
import { touch } from '$lib/components/admin/context'
import { upload } from '$lib/components/admin/staged'
import { grow } from '$lib/components/admin/grow'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import SocialLinks from '$lib/components/SocialLinks.svelte'
import { storefrontSections } from '$lib/data/storefront'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const store = $derived(data.storefront)
let revision = $state(0)
let savingCopy = $state(false)
/** @type {typeof form} */
let dismissed = $state(null)
/** @type {import('$lib/components/admin/context').Feedback | null} */
const feedback = $derived(form !== dismissed && form?.source === 'storefront' && 'message' in form ? form : null)
/** @type {boolean | null} */
let highlightsDraft = $state(null)
const showHighlights = $derived(highlightsDraft ?? store.showHighlights)
const FORM = 'storefront-copy'
const startHighlights = () => Object.fromEntries(data.products.map((product) => [product.id, product.highlight]))
let highlights = $state(untrack(startHighlights))
/** new photos by kind, uploaded on Simpan @type {Partial<Record<'hero' | 'footer' | 'og', import('$lib/components/admin/staged').Staged>>} */
let images = $state({})
const draftJson = $derived(JSON.stringify([highlights, Object.keys(images)]))
$effect(() => {
  draftJson
  touch(FORM)
})
let progress = $state('')
const published = $derived(data.products.filter((product) => product.published))
const highlighted = $derived(published.some((product) => highlights[product.id]))
/** @type {Record<string, { label: string, max: number, optional: boolean }>} */
const fields = Object.fromEntries(storefrontSections.flatMap((section) => section.fields)
  .map(([key, label, max, optional]) => [key, { label, max, optional: Boolean(optional) }]))
/** @param {string} key */
const attrs = (key) => ({
  name: key, form: 'storefront-copy', disabled: savingCopy, maxlength: fields[key].max, required: !fields[key].optional,
  'aria-invalid': feedback?.field === key, 'aria-describedby': feedback?.field === key ? 'storefront-error' : undefined,
})
/** @param {string} key */
const value = (key) => String(store[/** @type {keyof typeof store} */ (key)] ?? '')
/** @param {string} key */
const hint = (key) => fields[key].optional ? `+ ${fields[key].label.toLowerCase()} (opsional)` : fields[key].label

function clearDraft() {
  for (const picked of Object.values(images)) URL.revokeObjectURL(picked.url)
  images = {}
  highlights = startHighlights()
  touch(FORM)
}
let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(clearDraft)
  }
})

function cancel() {
  dismissed = form
  highlightsDraft = null
  revision++
  clearDraft()
}

/** @param {'hero' | 'footer' | 'og'} kind @param {import('$lib/components/admin/staged').Staged} picked */
function stage(kind, picked) {
  if (images[kind]) URL.revokeObjectURL(images[kind].url)
  images[kind] = picked
}

/** Uploads the new photos; their tickets go with the texts. @param {FormData} formData */
async function sendPhotos(formData) {
  const entries = Object.entries(images)
  /** @type {Record<string, string>} */
  const tickets = {}
  try {
    for (const [index, [kind, picked]] of entries.entries()) {
      progress = `Mengunggah foto ${index + 1} dari ${entries.length}…`
      tickets[kind] = await upload(picked, { kind })
    }
  } finally {
    progress = ''
  }
  formData.set('images', JSON.stringify(tickets))
  formData.set('highlights', JSON.stringify(highlights))
}
</script>

{#snippet line(/** @type {string} */ key)}
  <span class="live-grow"><input use:grow size="1" {...attrs(key)} defaultValue={value(key)} placeholder={hint(key)} aria-label={fields[key].label} oninput={track} /></span>
{/snippet}
{#snippet para(/** @type {string} */ key)}
  <span class="live-grow block"><textarea use:grow rows="1" cols="1" {...attrs(key)} defaultValue={value(key)} placeholder={hint(key)} aria-label={fields[key].label} oninput={track}></textarea></span>
{/snippet}
{#snippet meta(/** @type {string} */ key, /** @type {string} */ note)}
  <label class="live-meta">{fields[key].label} <small>{note}</small>
    <input {...attrs(key)} defaultValue={value(key)} oninput={track} />
  </label>
{/snippet}
{#snippet part(/** @type {string} */ id, /** @type {string} */ title, /** @type {string} */ href)}
  <div class="live-part-head">
    <h2 id={`part-${id}`}>{title}</h2>
    {#if href}<a class="admin-text" {href} target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
  </div>
{/snippet}

<svelte:window onkeydown={(event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  const editor = document.getElementById('storefront-copy')
  if (!(editor instanceof HTMLFormElement)) return
  event.preventDefault()
  editor.requestSubmit()
}} />

<div class="live-bar">
  <h1>Tampilan toko</h1>
  <a class="admin-text" href="/" target="_blank" rel="noopener">Lihat toko ↗</a>
</div>
<p class="live-hint muted">Beranda web, bagian demi bagian. Klik teks bergaris putus-putus untuk mengubahnya, lalu Simpan. Foto diganti lewat tombol di pojok foto. Semua perubahan baru dikirim saat Simpan.</p>

{#key revision}
  <AdminForm id={FORM} action="?/save" source="storefront" errorId="storefront-error" bind:pending={savingCopy} form={form === dismissed ? null : form} track before={sendPhotos}>
    {#snippet children(pending, _field, _feedback, dirty)}
      <input type="hidden" name="draft" value={draftJson} />
      <EditorSave {pending} {dirty} message={progress || feedback?.message} oncancel={cancel} />
    {/snippet}
  </AdminForm>

  <div class="live-parts">
    <section aria-labelledby="part-hero">
      {@render part('hero', 'Hero', '/#hero')}
      <div class="live-page live-hero">
        {#if images.hero}<img class="live-hero-photo" src={images.hero.url} width={images.hero.images[0].width} height={images.hero.images[0].height} alt="" />
        {:else if store.hero.src}<img class="live-hero-photo" src={store.hero.src} srcset={store.hero.srcset} sizes="(min-width: 1024px) 70vw, 100vw" width={store.hero.width} height={store.hero.height} alt="" />{/if}
        <div class="live-hero-veil" aria-hidden="true"></div>
        <div class="live-hero-top">
          <img class="live-hero-logo" src="/brand/logo-kalatu.webp" width="501" height="244" alt="Kalatu" />
          <p class="live-hero-tagline">{@render line('tagline')}</p>
        </div>
        <div class="live-hero-bottom">
          <div class="live-hero-lede">{@render para('lede')}</div>
          <p class="live-hero-pillars">{@render line('pillar1')} <span aria-hidden="true">|</span> {@render line('pillar2')} <span aria-hidden="true">|</span> {@render line('pillar3')}</p>
          <SocialLinks settings={data.settings} />
        </div>
        <div class="live-photo-tool"><ImageUpload kind="hero" label={images.hero ? 'Ganti lagi' : 'Ganti foto'} disabled={savingCopy} onpick={(picked) => stage('hero', picked)} /></div>
      </div>
      {@render meta('heroAlt', 'dibacakan untuk pengunjung tunanetra')}
    </section>

    <section aria-labelledby="part-highlights">
      {@render part('highlights', 'Sorotan', showHighlights && highlighted ? '/#highlights' : '')}
      <div class="live-page live-block" class:is-off={!showHighlights}>
        <div class="live-block-tools">
          <label class="live-check"><input type="checkbox" name="showHighlights" form="storefront-copy" disabled={savingCopy} checked={showHighlights}
            onchange={(event) => { highlightsDraft = event.currentTarget.checked; track(event) }} /> Tampilkan carousel sorotan</label>
          <a class="admin-text" href="/admin/products">Atur urutan di Katalog</a>
        </div>
        <p class="live-heading">{@render line('productsHeading')}</p>
        {#if !showHighlights}<p class="live-note">Carousel disembunyikan dari web.</p>
        {:else if !highlighted}<p class="live-note">Belum ada produk tampil yang masuk sorotan, jadi carousel tidak muncul di web.</p>{/if}
        <ul class="live-strip">
          {#each data.products as product (product.id)}
            <li class:is-dim={!highlights[product.id] || !product.published}>
              <span class="live-strip-photo">
                <ProductPhoto src={product.thumb} alt="" />
                {#if !product.published}<span class="live-flag">Disembunyikan</span>{:else if !highlights[product.id]}<span class="live-flag">Tidak disorot</span>{/if}
              </span>
              <span class="live-strip-caption">{product.name} {product.type}</span>
              <span class="live-switch">Sorotan <Switch bind:checked={highlights[product.id]} label={`Sorot ${product.name}`} disabled={savingCopy} /></span>
            </li>
          {/each}
        </ul>
      </div>
    </section>

    <section aria-labelledby="part-catalog">
      {@render part('catalog', 'Katalog', '/#catalog')}
      <div class="live-page live-block">
        <p class="live-heading">{@render line('catalogHeading')}</p>
        <div class="live-intro">{@render para('catalogIntro')}</div>
        <ul class="live-mini" aria-label="Produk di katalog">
          {#each published.slice(0, 4) as product (product.id)}
            <li><ProductPhoto src={product.thumb} alt="" /><span>{product.name} {product.type}</span></li>
          {/each}
        </ul>
        <p class="live-note">{published.length} produk tampil. Produknya diatur di <a class="admin-text" href="/admin/products">Katalog</a>.</p>
      </div>
    </section>

    <section aria-labelledby="part-faq">
      {@render part('faq', 'FAQ', data.faq.length ? '/#faq' : '')}
      <div class="live-page live-block">
        {#if data.faq.length}
          <ul class="live-faq">{#each data.faq as entry (entry.id)}<li><span aria-hidden="true">›</span> {entry.title}</li>{/each}</ul>
        {:else}<p class="live-note">Belum ada pertanyaan, bagian ini tidak tampil di web.</p>{/if}
        <p class="live-note">Pertanyaan dan jawaban diubah di <a class="admin-text" href="/admin/faq">FAQ</a>.</p>
      </div>
      {@render meta('faqHeading', 'tidak tampil, hanya dibacakan pembaca layar')}
    </section>

    <section aria-labelledby="part-footer">
      {@render part('footer', 'Footer', '/#footer')}
      <div class="live-page live-footer">
        <div class="live-footer-copy">
          <p class="eyebrow">{@render line('footerEyebrow')}</p>
          <div class="live-footer-lede">{@render para('newsletter')}</div>
          <div class="live-footer-mail" aria-hidden="true"><i>Alamat email</i><span>→</span></div>
          <div class="live-footer-cols">
            <div><p class="eyebrow">Pesan</p><p>WhatsApp</p><p>Email</p></div>
            <div><p class="eyebrow">Cerita</p><p>TikTok</p><p>Instagram</p></div>
            <div><p class="eyebrow">Studio</p><p>{@render line('studioName')}</p><p>{@render line('studioLocation')}</p><p>{@render line('studioTagline')}</p></div>
          </div>
          <p class="live-note">Nomor, email, dan tautan media sosial diubah di <a class="admin-text" href="/admin/settings">Pengaturan</a>.</p>
        </div>
        <div class="live-footer-photo">
          {#if images.footer}<img src={images.footer.url} width={images.footer.images[0].width} height={images.footer.images[0].height} alt="" />
          {:else if store.footer.src}<img src={store.footer.src} width={store.footer.width} height={store.footer.height} alt="" loading="lazy" />{/if}
          <div class="live-photo-tool"><ImageUpload kind="footer" label={images.footer ? 'Ganti lagi' : 'Ganti foto'} disabled={savingCopy} onpick={(picked) => stage('footer', picked)} /></div>
        </div>
      </div>
      {@render meta('footerAlt', 'opsional, dibacakan untuk pengunjung tunanetra')}
    </section>

    <section aria-labelledby="part-seo">
      {@render part('seo', 'Google dan tautan yang dibagikan', '')}
      <div class="live-page live-seo">
        <div class="live-seo-card">
          <p class="live-seo-label">Di hasil pencarian Google</p>
          <p class="live-seo-url">secarik-kalatu.vercel.app</p>
          <p class="live-seo-title">{@render para('title')}</p>
          <div class="live-seo-desc">{@render para('description')}</div>
        </div>
        <div class="live-seo-card">
          <p class="live-seo-label">Saat link dibagikan di WhatsApp dan media sosial</p>
          <div class="live-share">
            <div class="live-share-photo">
              {#if images.og}<img src={images.og.url} width={images.og.images[0].width} height={images.og.images[0].height} alt="" />
              {:else if store.og.src}<img src={store.og.src} width={store.og.width} height={store.og.height} alt="" loading="lazy" />{/if}
              <div class="live-photo-tool"><ImageUpload kind="og" label={images.og ? 'Ganti lagi' : 'Ganti gambar'} disabled={savingCopy} onpick={(picked) => stage('og', picked)} /></div>
            </div>
            <div class="live-share-text">
              <p class="live-share-title">{@render para('socialTitle')}</p>
              <div class="live-share-desc">{@render para('socialDescription')}</div>
              <p class="live-seo-url">secarik-kalatu.vercel.app</p>
            </div>
          </div>
        </div>
      </div>
      {@render meta('socialAlt', 'dibacakan untuk pengunjung tunanetra')}
    </section>
  </div>
{/key}

<script module>
/** @param {Event} event */
function track(event) {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
    event.target.form?.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
</script>

<style>
.live-parts { display: grid; grid-template-columns: minmax(0, 1fr); gap: clamp(36px, 5vw, 56px); }
.live-part-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 16px; margin-bottom: 10px; }
.live-part-head h2 { margin: 0; font-size: 18px; }
.live-meta { display: grid; gap: 4px; margin-top: 12px; max-width: 720px; font-weight: 600; }
.live-meta small { font-weight: 400; color: var(--admin-muted); }
.live-photo-tool { position: absolute; z-index: 3; right: 12px; top: 12px; max-width: min(300px, calc(100% - 24px)); padding: 8px 10px; background: #fff; border-radius: 8px; box-shadow: 0 4px 14px #2525281f; font: 13px/1.4 var(--admin-font); color: var(--admin-ink); }
.live-note a { min-height: 0; display: inline; padding: 0; }

/* hero: same layers and type as HeroSection, sized to this box instead of the window */
.live-hero { position: relative; container-type: inline-size; display: flex; flex-direction: column; justify-content: space-between; align-items: center; aspect-ratio: 2 / 1; min-height: 460px; overflow: hidden; text-align: center; background: var(--bg-soft); }
.live-hero-photo { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 47%; }
.live-hero-veil { position: absolute; inset: 0; pointer-events: none; background:
  radial-gradient(60% 42% at 50% 22%, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0) 72%),
  radial-gradient(75% 42% at 50% 88%, rgba(255, 255, 255, 0.84), rgba(255, 255, 255, 0) 74%); }
.live-hero-top, .live-hero-bottom { position: relative; z-index: 2; width: 100%; padding-inline: 24px; display: flex; flex-direction: column; align-items: center;
  text-shadow: 0 0 2px rgba(255, 255, 255, 0.95), 0 0 10px rgba(255, 255, 255, 0.9), 0 0 22px rgba(255, 255, 255, 0.75); }
.live-hero-top { padding-top: clamp(28px, 6cqi, 80px); }
.live-hero-bottom { padding-bottom: clamp(20px, 4cqi, 52px); gap: 6px; }
.live-hero-logo { width: clamp(150px, 19cqi, 300px); height: auto; }
.live-hero-tagline { margin: 0.2em 0 0; font-style: italic; font-size: clamp(20px, 2.4cqi, 36px); line-height: 1.2; }
.live-hero-lede { width: 100%; font-size: clamp(19px, 2.2cqi, 34px); line-height: 1.25; }
.live-hero-pillars { margin: 0; font-size: clamp(15px, 1.4cqi, 21px); color: var(--ink-soft); }
.live-hero-pillars > span[aria-hidden] { margin-inline: 0.35em; }

/* the other parts */
.live-block { padding: clamp(28px, 5vw, 56px) clamp(20px, 4vw, 48px); text-align: center; transition: opacity 160ms ease; }
.live-block.is-off .live-strip { opacity: .45; }
.live-block-tools { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 16px; margin: calc(-1 * clamp(12px, 2vw, 32px)) 0 20px; font: 14px/1.4 var(--admin-font); color: var(--admin-ink); text-align: start; }
.live-check { display: flex; align-items: center; gap: 8px; min-height: 44px; font-weight: 600; cursor: pointer; }
.live-check input { width: 19px; height: 19px; accent-color: var(--admin-ink); }
.live-heading { margin: 0 0 clamp(24px, 4vw, 48px); font-family: 'Fraunces', var(--serif); font-size: clamp(32px, 3.8vw, 50px); line-height: 1.1; letter-spacing: -0.022em; }
.live-intro { max-width: 54ch; margin: calc(-1 * clamp(8px, 2vw, 24px)) auto 32px; }
.live-strip { display: grid; grid-auto-flow: column; grid-auto-columns: clamp(150px, 22%, 240px); gap: 20px; list-style: none; margin: 0; padding: 4px 4px 12px; overflow-x: auto; }
.live-strip li { display: grid; gap: 8px; justify-items: center; align-content: start; }
.live-strip li.is-dim .live-strip-photo, .live-strip li.is-dim .live-strip-caption { opacity: .45; }
.live-strip-photo { position: relative; display: block; width: 100%; }
.live-strip-photo > :global(:is(img, .photo-pending)), .live-mini :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.live-strip-caption { font-size: 18px; line-height: 1.3; }
.live-strip .live-switch { font: 13px var(--admin-font); color: var(--admin-ink); }
.live-flag { position: absolute; left: 6px; top: 6px; padding: 1px 7px; border-radius: 4px; background: #fff; color: var(--admin-ink); font: 600 12px/1.6 var(--admin-font); }
.live-mini { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; max-width: 760px; list-style: none; margin: 0 auto 20px; padding: 0; opacity: .7; }
.live-mini li { display: grid; gap: 6px; font-size: 15px; line-height: 1.3; }
.live-faq { max-width: 760px; list-style: none; margin: 0 auto 16px; padding: 0; text-align: start; }
.live-faq li { display: flex; gap: 12px; padding-block: 12px; border-bottom: 1px solid var(--line); font-size: clamp(19px, 2.2vw, 24px); line-height: 1.3; }

/* footer: SiteFooter's layout, image on the right */
.live-footer { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 0.5fr); overflow: hidden; background: #f1e9d9; }
.live-footer-copy { display: grid; gap: 16px; align-content: start; padding: clamp(28px, 5vw, 64px) clamp(20px, 4vw, 48px); font-size: 16px; }
.live-footer-copy .eyebrow { margin: 0; color: var(--ink); }
.live-footer-copy p { margin: 0; }
.live-footer-lede { max-width: 42ch; line-height: 1.75; }
.live-footer-mail { display: flex; justify-content: space-between; max-width: 42ch; padding-bottom: 6px; border-bottom: 1px solid var(--ink); }
.live-footer-cols { display: flex; flex-wrap: wrap; gap: 20px clamp(24px, 4vw, 56px); margin-top: 12px; }
.live-footer-cols > div { display: grid; gap: 10px; align-content: start; letter-spacing: 0.03em; }
.live-footer-photo { position: relative; min-height: 320px; background: var(--ink); }
.live-footer-photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }

/* Google result and link card */
.live-seo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; padding: clamp(20px, 3vw, 32px); font: 14px/1.5 var(--admin-font); background: #fff; }
.live-seo-label { margin: 0 0 12px; font-weight: 600; color: var(--admin-muted); }
.live-seo-card p { margin: 0; }
.live-seo-url { color: #4d5156; font-size: 13px; }
.live-seo-title { margin: 2px 0 4px !important; color: #1a0dab; font-size: 20px; line-height: 1.3; }
.live-seo-desc { color: #4d5156; }
.live-share { overflow: hidden; border: 1px solid var(--admin-line); border-radius: 10px; background: #f7f7f7; }
.live-share-photo { position: relative; aspect-ratio: 1200 / 630; background: var(--bg-soft); }
.live-share-photo img { width: 100%; height: 100%; object-fit: cover; }
.live-share-text { display: grid; gap: 2px; padding: 10px 12px; }
.live-share-title { font-weight: 600; font-size: 15px; }
.live-share-desc { color: #4d5156; }

@media (max-width: 760px) {
  .live-hero { aspect-ratio: 3 / 5; min-height: 0; }
  .live-hero-veil { background:
    radial-gradient(90% 30% at 50% 20%, rgba(255, 255, 255, 0.86), rgba(255, 255, 255, 0) 75%),
    radial-gradient(90% 32% at 50% 88%, rgba(255, 255, 255, 0.8), rgba(255, 255, 255, 0) 75%); }
  .live-photo-tool { top: auto; bottom: 12px; }
  .live-hero .live-photo-tool { top: 12px; bottom: auto; }
  .live-hero .live-photo-tool :global(small) { display: none; }
  .live-hero-top { padding-top: 76px; }
  .live-hero-lede { width: min(100%, 28ch); }
  .live-strip { grid-auto-columns: 46%; }
  .live-mini { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .live-footer { grid-template-columns: 1fr; }
  .live-footer-photo { min-height: 0; aspect-ratio: 4 / 5; }
  .live-seo { grid-template-columns: 1fr; }
}
</style>

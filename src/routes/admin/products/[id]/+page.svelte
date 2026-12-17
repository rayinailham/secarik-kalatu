<script>
// The product page as the web shows it. Every change is a draft, saved automatically and not shown on the web
// until Publikasikan. New photos are uploaded right away into the draft.
import { goto, invalidateAll } from '$app/navigation'
import { tick, untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import DraftForm from '$lib/components/admin/DraftForm.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import LiveChart from '$lib/components/admin/LiveChart.svelte'
import LiveCopy from '$lib/components/admin/LiveCopy.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import Switch from '$lib/components/admin/Switch.svelte'
import { touch } from '$lib/components/admin/context'
import { upload } from '$lib/components/admin/staged'
import { grow } from '$lib/components/admin/grow'
import { sortBySize } from '$lib/size-chart'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const product = $derived(data.product)
const FORM = 'product-edit'
const statuses = { available: 'Tersedia', booked: 'Dibooking', sold: 'Terjual' }

/** @typedef {{ id?: string, ticket?: string, src?: string | null, full?: string | null, width?: number | null, height?: number | null }} Photo */
/** @typedef {{ id: string, name: string, sizes: string, status: string, src?: string | null, ticket?: string }} Variant */
const start = () => ({
  published: data.product.published,
  highlight: data.product.highlight,
  /** @type {Photo[]} */
  photos: data.photos.map((photo) => ({ ...photo })),
  /** @type {Variant[]} */
  variants: data.variants.map(({ id, name, sizes, status, src, ticket }) => ({ id, name, sizes: sizes.join(', '), status, src, ticket })),
})
let draft = $state(untrack(start))
const json = $derived(JSON.stringify({
  published: draft.published,
  highlight: draft.highlight,
  photos: draft.photos.map(({ id, ticket }) => id ? { id } : { ticket }),
  variants: draft.variants.map(({ id, name, sizes, status, ticket }) => ({ id, name, sizes, status, ticket })),
}))
$effect(() => {
  json
  touch(FORM)
})
let revision = $state(0)
let saving = $state(false)
let uploading = $state(0)
let selected = $state('')
const keyOf = (/** @type {Photo} */ item) => item.id ?? item.ticket ?? ''
const photoIndex = $derived(Math.max(0, draft.photos.findIndex((photo) => keyOf(photo) === selected)))
const photo = $derived(draft.photos[photoIndex])
let dragging = $state('')
let dropTarget = $state('')

let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(() => {
      draft = start()
      revision++
    })
  }
})

/** @param {import('$lib/components/admin/staged').Staged} picked @param {string} [variant] */
async function send(picked, variant) {
  uploading++
  try {
    return await upload(picked, variant ? { product: product.id, variant } : { product: product.id })
  } finally {
    uploading--
  }
}

/** @param {import('$lib/components/admin/staged').Staged} picked */
async function addPhoto(picked) {
  const ticket = await send(picked)
  draft.photos.push({ ticket, src: picked.url, full: picked.url, width: picked.images[0].width, height: picked.images[0].height })
  selected = ticket
}

/** @param {number} from @param {number} to */
function movePhoto(from, to) {
  const [item] = draft.photos.splice(from, 1)
  draft.photos.splice(to, 0, item)
  selected = keyOf(item)
}

/** @param {number} direction */
function showPhoto(direction) {
  selected = keyOf(draft.photos[(photoIndex + direction + draft.photos.length) % draft.photos.length])
}

/** @param {DragEvent} event @param {number} index */
function dropPhoto(event, index) {
  event.preventDefault()
  const from = draft.photos.findIndex((item) => keyOf(item) === dragging)
  dragging = dropTarget = ''
  if (from >= 0 && from !== index) movePhoto(from, index)
}

/** @param {number} index @param {number} offset */
function moveVariant(index, offset) {
  const [item] = draft.variants.splice(index, 1)
  draft.variants.splice(index + offset, 0, item)
}

async function addVariant() {
  draft.variants.push({ id: crypto.randomUUID(), name: '', sizes: '', status: 'available' })
  await tick()
  const inputs = document.querySelectorAll('.live-variant input[data-name]')
  const last = inputs[inputs.length - 1]
  if (last instanceof HTMLInputElement) last.focus()
}

function sortVariants() {
  const editor = document.getElementById(FORM)
  const sizes = String(editor instanceof HTMLFormElement ? new FormData(editor).get('sizes') ?? '' : '').split(',').map((size) => size.trim()).filter(Boolean)
  const order = sortBySize(draft.variants.map((variant) => ({ id: variant.id, sizes: variant.sizes.split(',').map((size) => size.trim()).filter(Boolean) })), sizes)
  draft.variants.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
}

const discarded = () => data.isNew ? goto('/admin/products') : invalidateAll()
</script>

<div class="live-bar">
  <h1 class="visually-hidden">{data.isNew ? 'Produk baru' : `Ubah ${product.name} ${product.type}`}</h1>
  <a class="admin-text" href="/admin/products">‹ Katalog</a>
  <div class="live-bar-status">
    <span class="live-switch">Tampil di web <Switch bind:checked={draft.published} label="Tampilkan produk ini di web" disabled={saving} /></span>
    <span class="live-switch">Masuk carousel <Switch bind:checked={draft.highlight} label="Masukkan produk ini ke carousel beranda" disabled={saving} /></span>
    {#if data.webSlug}<a class="admin-text" href={`/p/${data.webSlug}`} target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
    {#if !data.isNew}
      <AdminForm action="?/delete" source="delete-product" {form} confirm={`Hapus produk ${product.name} dari web dan admin, beserta semua foto dan variannya?`}>
        {#snippet children(pending)}
          <button class="admin-button danger" type="submit" disabled={pending || saving}>Hapus produk{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
        {/snippet}
      </AdminForm>
    {/if}
  </div>
</div>
<p class="live-hint muted">
  {#if data.isNew}Produk baru. Tulis langsung di sini, semuanya tersimpan otomatis sebagai draf. Produk muncul di web setelah <strong>Publikasikan</strong>.
  {:else}Halaman ini tampil seperti di web. Perubahan tersimpan otomatis sebagai draf dan baru tampil di web setelah <strong>Publikasikan</strong>.{/if}
</p>

<input type="hidden" name="draft" form={FORM} value={json} />
<article class="live-page live-product">
  <div class="live-overview">
    <section id="photos" class="admin-section" aria-label="Foto produk">
      <div class="live-gallery">
        {#if draft.photos.length > 1}<button type="button" class="live-arrow" aria-label="Foto sebelumnya" onclick={() => showPhoto(-1)}>‹</button>{/if}
        <span class="live-photo"><ProductPhoto src={photo?.full} alt={photo ? `Foto ${photoIndex + 1}` : ''} width={photo?.width ?? 600} height={photo?.height ?? 800} eager /></span>
        {#if draft.photos.length > 1}<button type="button" class="live-arrow" aria-label="Foto berikutnya" onclick={() => showPhoto(1)}>›</button>{/if}
      </div>
      <div class="live-tools">
        {#if photo}
          <span class="live-tag">{photoIndex === 0 ? 'Foto utama' : `Foto ${photoIndex + 1}`} · {photoIndex + 1}/{draft.photos.length}</span>
          <div class="admin-actions">
            {#if photoIndex}<button type="button" class="admin-button" disabled={saving} onclick={() => movePhoto(photoIndex, 0)}>Jadikan utama</button>{/if}
            <button type="button" class="admin-button" disabled={saving || photoIndex === 0} aria-label={`Geser foto ${photoIndex + 1} ke depan`} onclick={() => movePhoto(photoIndex, photoIndex - 1)}><span class="admin-symbol" aria-hidden="true">‹</span></button>
            <button type="button" class="admin-button" disabled={saving || photoIndex === draft.photos.length - 1} aria-label={`Geser foto ${photoIndex + 1} ke belakang`} onclick={() => movePhoto(photoIndex, photoIndex + 1)}><span class="admin-symbol" aria-hidden="true">›</span></button>
            <button type="button" class="admin-button danger" disabled={saving} aria-label={`Hapus foto ${photoIndex + 1}`} onclick={() => { draft.photos.splice(photoIndex, 1); selected = '' }}>Hapus</button>
          </div>
          {#if draft.photos.length > 1}
            <ol class="live-thumbs" aria-label="Pilih foto, seret untuk mengurutkan">
              {#each draft.photos as item, index (keyOf(item))}
                <li class:drop-target={dragging && dropTarget === keyOf(item)}
                  ondragover={(event) => { if (dragging && dragging !== keyOf(item)) { event.preventDefault(); dropTarget = keyOf(item) } }}
                  ondrop={(event) => dropPhoto(event, index)}>
                  <button type="button" aria-label={`Lihat foto ${index + 1}`} aria-pressed={index === photoIndex} draggable="true"
                    onclick={() => selected = keyOf(item)}
                    ondragstart={(event) => { dragging = keyOf(item); event.dataTransfer?.setData('text/plain', dragging) }}
                    ondragend={() => { dragging = dropTarget = '' }}>
                    {#if item.src}<img src={item.src} alt="" width="48" height="64" />{/if}
                  </button>
                </li>
              {/each}
            </ol>
          {/if}
        {/if}
        <ImageUpload multiple label="+ Tambah foto" disabled={saving} onpick={addPhoto} />
      </div>
    </section>

    <section id="information" class="live-copy admin-section" aria-label="Teks produk">
      <DraftForm id={FORM} draftKey={`product:${product.id}`} source="product" {form} savedAt={data.savedAt} bind:pending={saving}
        message={uploading ? 'Mengunggah foto ke draf…' : undefined} ondiscard={discarded}>
        {#snippet children(pending, field, feedback)}
          {#key revision}<LiveCopy {product} fresh={data.isNew} {pending} {field} {feedback} />{/key}
        {/snippet}
      </DraftForm>
    </section>
  </div>

  <section id="size-chart" class="live-section admin-section" aria-labelledby="size-heading">
    <h2 id="size-heading" class="live-summary"><span aria-hidden="true">›</span> Size Chart</h2>
    {#if !product.size_chart?.rows?.length}<p class="live-note">Belum ada size chart. Bagian ini tidak tampil di web.</p>
    {:else if !product.size_chart.rows.every((/** @type {string[]} */ row) => row.every((cell) => cell.trim()))}<p class="live-note">Tabel tampil di web setelah semua sel terisi.</p>{/if}
    <p class="live-note">Klik judul kolom atau sel untuk mengubah. Isi bebas: angka, huruf, “20 x 15 cm”, atau harga.</p>
    {#key revision}<LiveChart chart={product.size_chart ?? null} formId={FORM} pending={saving} />{/key}
  </section>

  <section id="variants" class="live-section admin-section" aria-labelledby="variants-heading">
    <div class="live-section-head">
      <h2 id="variants-heading" class="live-summary"><span aria-hidden="true">›</span> Available Pieces</h2>
      {#if draft.variants.length > 1}<button type="button" class="admin-button" disabled={saving} onclick={sortVariants}>Urutkan menurut size</button>{/if}
    </div>
    {#if !draft.variants.length}<p class="live-note">Belum ada varian. Di web tampil “Varian segera hadir”.</p>{/if}
    <ul class="live-variants">
      {#each draft.variants as variant, index (variant.id)}
        {@const title = variant.name || `varian ${index + 1}`}
        <li class="live-variant">
          <ProductPhoto src={variant.src} alt="" width={300} height={400} />
          <p class="live-caption">
            <span class="live-grow"><input use:grow size="1" data-name bind:value={variant.name} maxlength="100" placeholder="Nama varian" aria-label={`Nama varian ${index + 1}`} disabled={saving} /></span><span aria-hidden="true">,</span>
            <span class="live-size">size <span class="live-grow"><input use:grow size="1" bind:value={variant.sizes} maxlength="360" placeholder="–" aria-label={`Ukuran ${title}, pisahkan dengan koma`} disabled={saving} /></span></span>
          </p>
          <select class="live-status" class:is-out={variant.status !== 'available'} bind:value={variant.status} disabled={saving} aria-label={`Status ${title}`}>
            {#each Object.entries(statuses) as [key, label] (key)}<option value={key}>{label}</option>{/each}
          </select>
          <div class="live-variant-tools">
            <ImageUpload label={variant.src ? 'Ganti foto' : '+ Foto'} disabled={saving} onpick={async (picked) => { variant.ticket = await send(picked, variant.id); variant.src = picked.url }} />
            <div class="admin-actions">
              <button type="button" class="admin-button" disabled={saving || index === 0} aria-label={`Geser ${title} ke depan`} onclick={() => moveVariant(index, -1)}><span class="admin-symbol" aria-hidden="true">‹</span></button>
              <button type="button" class="admin-button" disabled={saving || index === draft.variants.length - 1} aria-label={`Geser ${title} ke belakang`} onclick={() => moveVariant(index, 1)}><span class="admin-symbol" aria-hidden="true">›</span></button>
              <button type="button" class="admin-button danger" disabled={saving} aria-label={`Hapus ${title}`} onclick={() => draft.variants.splice(index, 1)}>Hapus</button>
            </div>
          </div>
        </li>
      {/each}
      <li class="live-variant">
        <button type="button" class="live-add-tile" disabled={saving} onclick={addVariant}><span aria-hidden="true">+</span> Tambah varian</button>
      </li>
    </ul>
  </section>
</article>

<style>
.live-gallery { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; }
.live-photo { grid-column: 2; grid-row: 1; }
.live-arrow { grid-row: 1; width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; }
.live-arrow:first-child { grid-column: 1; }
.live-arrow:last-child { grid-column: 3; }
.live-tools { display: grid; gap: 10px; margin: 14px 44px 0; font: 14px/1.5 var(--admin-font); color: var(--admin-ink); }
.live-tag { font-weight: 600; }
.live-thumbs { display: flex; flex-wrap: wrap; gap: 6px; list-style: none; margin: 0; padding: 0; }
.live-thumbs button { display: block; width: 44px; height: 58px; padding: 0; border-radius: 4px; overflow: hidden; outline-offset: 2px; opacity: .7; }
.live-thumbs button[aria-pressed=true] { opacity: 1; outline: 2px solid var(--admin-ink); }
.live-thumbs img { width: 100%; height: 100%; object-fit: cover; }
.live-thumbs li.drop-target button { outline: 2px dashed var(--admin-copper); }
.live-section-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px; }
.live-section-head :global(.admin-button) { font: 14px var(--admin-font); }
.live-variants { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 8px 20px; padding: 0; margin: 26px 0 0; }
/* photo, caption, status and tools line up across a row even when a name wraps */
.live-variant { display: grid; grid-row: span 4; grid-template-rows: subgrid; align-content: start; row-gap: 8px; margin-bottom: 24px; }
.live-variant:last-child > .live-add-tile { grid-row: 1; }
.live-variant > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.live-caption { display: flex; flex-wrap: wrap; justify-content: center; align-content: start; align-items: baseline; gap: 0 .3em; margin: 0 0 4px; font-size: 20px; line-height: 1.3; text-align: center; }
.live-caption input { text-align: center; }
.live-size { display: inline-flex; align-items: baseline; gap: .25em; color: var(--ink-soft); }
.live-caption > [aria-hidden] { margin-left: -.3em; }
.live-variant :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 9px; }
.live-status { min-height: 36px; padding-block: 4px; }
.live-status.is-out { color: #8a532e; }
.live-variant-tools { display: grid; align-content: start; gap: 6px; font: 13px/1.4 var(--admin-font); color: var(--admin-ink); }
.live-add-tile { display: grid; place-content: center; gap: 4px; width: 100%; aspect-ratio: 3 / 4; border: 1px dashed var(--admin-field); background: var(--admin-paper); color: var(--admin-ink); font: 600 14px var(--admin-font); border-radius: 4px; }
.live-add-tile span { font-size: 30px; font-weight: 400; line-height: 1; }
@media (hover: hover) and (pointer: fine) {
  .live-add-tile:hover { background: #eeeef0; }
  .live-thumbs button:hover { opacity: 1; }
}
@media (max-width: 760px) {
  .live-gallery { max-width: 480px; width: 100%; margin-inline: auto; }
  .live-variants { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 14px; }
}
</style>

<script>
// The product page as the web shows it. Every change waits in the browser as one draft until Simpan;
// new photos are uploaded then too.
import { onMount, tick, untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import LiveChart from '$lib/components/admin/LiveChart.svelte'
import LiveCopy from '$lib/components/admin/LiveCopy.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import Switch from '$lib/components/admin/Switch.svelte'
import { touch, useAdmin } from '$lib/components/admin/context'
import { upload } from '$lib/components/admin/staged'
import { grow } from '$lib/components/admin/grow'
import { sortBySize } from '$lib/size-chart'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const product = $derived(data.product)
const admin = useAdmin()
const FORM = 'product-edit'
const statuses = { available: 'Tersedia', booked: 'Dibooking', sold: 'Terjual' }

/** @typedef {{ id?: string, key?: string, src?: string | null, full?: string | null, width?: number, height?: number }} Photo */
/** @typedef {{ id: string, name: string, sizes: string, status: 'available' | 'booked' | 'sold', src?: string | null, photo?: string }} Variant */
/** photos picked but not uploaded yet, by key @type {Map<string, import('$lib/components/admin/staged').Staged>} */
const staged = new Map()
const start = () => ({
  published: data.product.published,
  highlight: data.product.highlight,
  /** @type {Photo[]} */
  photos: data.photos.map(({ id, src, full, width, height }) => ({ id, src, full, width, height })),
  /** @type {Variant[]} */
  variants: data.variants.map(({ id, name, sizes, status, src }) => ({ id, name, sizes: sizes.join(', '), status, src })),
})
let draft = $state(untrack(start))
const json = $derived(JSON.stringify({
  published: draft.published,
  highlight: draft.highlight,
  photos: draft.photos.map(({ id, key }) => id ? { id } : { key }),
  variants: draft.variants.map(({ id, name, sizes, status, photo }) => ({ id, name, sizes, status, photo })),
}))
$effect(() => {
  json
  touch(FORM)
})
let revision = $state(0)
let saving = $state(false)
let progress = $state('')
/** @type {typeof form} */
let dismissed = $state(null)
/** @type {import('$lib/components/admin/context').Feedback | null} */
const feedback = $derived(form !== dismissed && form?.source === 'product' && 'message' in form ? form : null)
let selected = $state('')
const photoIndex = $derived(Math.max(0, draft.photos.findIndex((photo) => (photo.id ?? photo.key) === selected)))
const photo = $derived(draft.photos[photoIndex])
let dragging = $state('')
let dropTarget = $state('')

/** Back to the saved product: after Batal, and after a save brings fresh data. */
function reset() {
  for (const { url } of staged.values()) URL.revokeObjectURL(url)
  staged.clear()
  draft = start()
  dismissed = form
  revision++
  touch(FORM)
}
let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(reset)
  }
})

/** @param {import('$lib/components/admin/staged').Staged} picked */
function stage(picked) {
  const key = crypto.randomUUID()
  staged.set(key, picked)
  return key
}

/** @param {import('$lib/components/admin/staged').Staged} picked */
function addPhoto(picked) {
  const key = stage(picked)
  draft.photos.push({ key, src: picked.url, full: picked.url, width: picked.images[0].width, height: picked.images[0].height })
  selected = key
}

/** @param {number} from @param {number} to */
function movePhoto(from, to) {
  const [item] = draft.photos.splice(from, 1)
  draft.photos.splice(to, 0, item)
  selected = item.id ?? item.key ?? ''
}

/** @param {number} direction */
function showPhoto(direction) {
  const next = draft.photos[(photoIndex + direction + draft.photos.length) % draft.photos.length]
  selected = next.id ?? next.key ?? ''
}

/** @param {DragEvent} event @param {number} index */
function dropPhoto(event, index) {
  event.preventDefault()
  const from = draft.photos.findIndex((item) => (item.id ?? item.key) === dragging)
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

/** Uploads the new photos and puts their tickets in the draft that is sent. @param {FormData} formData */
async function sendPhotos(formData) {
  const sent = JSON.parse(String(formData.get('draft')))
  const jobs = [
    ...sent.photos.filter((/** @type {{ key?: string }} */ item) => item.key).map((/** @type {{ key: string, ticket?: string }} */ item) => ({ item, key: item.key, target: { product: product.id } })),
    ...sent.variants.filter((/** @type {{ photo?: string }} */ item) => item.photo).map((/** @type {{ id: string, photo: string, ticket?: string }} */ item) => ({ item, key: item.photo, target: { product: product.id, variant: item.id } })),
  ]
  try {
    for (const [index, { item, key, target }] of jobs.entries()) {
      progress = `Mengunggah foto ${index + 1} dari ${jobs.length}…`
      const picked = staged.get(key)
      if (!picked) throw new Error('Foto baru hilang dari halaman. Pilih lagi.')
      item.ticket = await upload(picked, target)
      delete item.key
      delete item.photo
    }
  } finally {
    progress = ''
  }
  formData.set('draft', JSON.stringify(sent))
}

/** @param {KeyboardEvent} event */
function shortcut(event) {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  const editor = document.getElementById(FORM)
  if (!(editor instanceof HTMLFormElement)) return
  event.preventDefault()
  editor.requestSubmit()
}

onMount(() => {
  if (data.created) admin.saved()
  const details = document.getElementById('description')
  if (location.hash === '#description' && details instanceof HTMLDetailsElement) details.open = true
})
</script>

<svelte:window onkeydown={shortcut} />

<div class="live-bar">
  <h1 class="visually-hidden">Ubah {product.name} {product.type}</h1>
  <a class="admin-text" href="/admin/products">‹ Katalog</a>
  <div class="live-bar-status">
    <span class="live-switch">Tampil <Switch bind:checked={draft.published} label={`Tampilkan ${product.name} di web`} disabled={saving} /></span>
    <span class="live-switch">Sorotan <Switch bind:checked={draft.highlight} label={`Sorot ${product.name}`} disabled={saving} /></span>
    {#if product.published}<a class="admin-text" href={`/p/${product.slug}`} target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
    <AdminForm action="?/delete" source="delete-product" {form} confirm={`Hapus produk ${product.name} beserta semua foto, varian, dan ukuran?`}>
      {#snippet children(pending)}
        <button class="admin-button danger" type="submit" disabled={pending || saving}>Hapus produk{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
      {/snippet}
    </AdminForm>
  </div>
</div>
<p class="live-hint muted">Halaman ini tampil seperti di web. Ubah apa saja di sini, perubahan baru dikirim saat Simpan.{#if !draft.published}{' '}Produk ini disembunyikan dari web.{/if}</p>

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
          <span class="live-tag">{photoIndex === 0 ? 'Foto utama' : `Foto ${photoIndex + 1}`} · {photoIndex + 1}/{draft.photos.length}{#if photo.key} · baru{/if}</span>
          <div class="admin-actions">
            {#if photoIndex}<button type="button" class="admin-button" disabled={saving} onclick={() => movePhoto(photoIndex, 0)}>Jadikan utama</button>{/if}
            <button type="button" class="admin-button" disabled={saving || photoIndex === 0} aria-label={`Geser foto ${photoIndex + 1} ke depan`} onclick={() => movePhoto(photoIndex, photoIndex - 1)}><span class="admin-symbol" aria-hidden="true">‹</span></button>
            <button type="button" class="admin-button" disabled={saving || photoIndex === draft.photos.length - 1} aria-label={`Geser foto ${photoIndex + 1} ke belakang`} onclick={() => movePhoto(photoIndex, photoIndex + 1)}><span class="admin-symbol" aria-hidden="true">›</span></button>
            <button type="button" class="admin-button danger" disabled={saving} aria-label={`Hapus foto ${photoIndex + 1}`} onclick={() => { draft.photos.splice(photoIndex, 1); selected = '' }}>Hapus</button>
          </div>
          {#if draft.photos.length > 1}
            <ol class="live-thumbs" aria-label="Pilih foto, seret untuk mengurutkan">
              {#each draft.photos as item, index (item.id ?? item.key)}
                <li class:drop-target={dragging && dropTarget === (item.id ?? item.key)}
                  ondragover={(event) => { if (dragging && dragging !== (item.id ?? item.key)) { event.preventDefault(); dropTarget = item.id ?? item.key ?? '' } }}
                  ondrop={(event) => dropPhoto(event, index)}>
                  <button type="button" aria-label={`Lihat foto ${index + 1}`} aria-pressed={index === photoIndex} draggable="true"
                    onclick={() => selected = item.id ?? item.key ?? ''}
                    ondragstart={(event) => { dragging = item.id ?? item.key ?? ''; event.dataTransfer?.setData('text/plain', dragging) }}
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
      <AdminForm id={FORM} errorId="product-edit-error" action="?/save" source="product" form={form === dismissed ? null : form} track bind:pending={saving} before={sendPhotos}>
        {#snippet children(pending, field, fieldFeedback, dirty)}
          {#key revision}<LiveCopy {product} {pending} {field} feedback={fieldFeedback} />{/key}
          <EditorSave {pending} {dirty} oncancel={reset} message={progress || feedback?.message} />
        {/snippet}
      </AdminForm>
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
        <li class="live-variant">
          <ProductPhoto src={variant.src} alt="" width={300} height={400} />
          <p class="live-caption">
            <span class="live-grow"><input use:grow size="1" data-name bind:value={variant.name} maxlength="100" placeholder="Nama varian" aria-label={`Nama varian ${index + 1}`} disabled={saving} /></span>
            <span class="live-size"><span aria-hidden="true">,</span> size <span class="live-grow"><input use:grow size="1" bind:value={variant.sizes} maxlength="360" placeholder="–" aria-label={`Ukuran ${variant.name || `varian ${index + 1}`}, pisahkan dengan koma`} disabled={saving} /></span></span>
          </p>
          <select class="live-status" class:is-out={variant.status !== 'available'} bind:value={variant.status} disabled={saving} aria-label={`Status ${variant.name || `varian ${index + 1}`}`}>
            {#each Object.entries(statuses) as [key, label] (key)}<option value={key}>{label}</option>{/each}
          </select>
          <div class="live-variant-tools">
            <ImageUpload label={variant.src ? 'Ganti foto' : '+ Foto'} disabled={saving} onpick={(picked) => { variant.photo = stage(picked); variant.src = picked.url }} />
            <div class="admin-actions">
              <button type="button" class="admin-button" disabled={saving || index === 0} aria-label={`Geser ${variant.name || `varian ${index + 1}`} ke depan`} onclick={() => moveVariant(index, -1)}><span class="admin-symbol" aria-hidden="true">‹</span></button>
              <button type="button" class="admin-button" disabled={saving || index === draft.variants.length - 1} aria-label={`Geser ${variant.name || `varian ${index + 1}`} ke belakang`} onclick={() => moveVariant(index, 1)}><span class="admin-symbol" aria-hidden="true">›</span></button>
              <button type="button" class="admin-button danger" disabled={saving} aria-label={`Hapus ${variant.name || `varian ${index + 1}`}`} onclick={() => draft.variants.splice(index, 1)}>Hapus</button>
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
.live-variants { list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 32px 20px; padding: 0; margin: 26px 0 0; }
.live-variant { display: grid; align-content: start; gap: 8px; }
.live-variant > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.live-caption { display: flex; flex-wrap: wrap; justify-content: center; align-items: baseline; gap: 0 .3em; margin: 0 0 4px; font-size: 20px; line-height: 1.3; text-align: center; }
.live-caption input { text-align: center; }
.live-size { display: inline-flex; align-items: baseline; gap: .25em; color: var(--ink-soft); }
.live-variant :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 9px; }
.live-status { min-height: 36px; padding-block: 4px; }
.live-status.is-out { color: #8a532e; }
.live-variant-tools { display: grid; gap: 6px; font: 13px/1.4 var(--admin-font); color: var(--admin-ink); }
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

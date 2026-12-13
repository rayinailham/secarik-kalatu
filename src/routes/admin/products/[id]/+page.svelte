<script>
import { onMount, tick } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import LiveCopy from '$lib/components/admin/LiveCopy.svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import ProductSwitch from '$lib/components/admin/ProductSwitch.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import { useAdmin } from '$lib/components/admin/context'
import { grow } from '$lib/components/admin/grow'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const { product, photos, variants, chart } = $derived(data)
const admin = useAdmin()
const statuses = { available: 'Tersedia', booked: 'Dibooking', sold: 'Terjual' }
let revision = $state(0)
/** @type {typeof form} */
let dismissed = $state(null)
/** @type {import('$lib/components/admin/context').Feedback | null} */
const productFeedback = $derived(form !== dismissed && form?.source === 'product' && 'message' in form ? form : null)
let selectedPhoto = $state('')
const photoIndex = $derived(Math.max(0, photos.findIndex((photo) => photo.id === selectedPhoto)))
const photo = $derived(photos[photoIndex])
let addingVariant = $state(false)
let dragging = $state('')
let dropTarget = $state('')
let dropId = $state('')
let dropBusy = $state(false)
const chartComplete = $derived(chart.length > 0 && chart.every((row) => [row.size, row.product_size, row.book_fit].every((value) => value != null && String(value).trim() !== '')))

/** @param {number} direction */
function showPhoto(direction) {
  selectedPhoto = photos[(photoIndex + direction + photos.length) % photos.length].id
}

function cancelEdit() {
  dismissed = form
  revision++
  tick().then(() => {
    const input = document.querySelector('#product-edit input')
    if (input instanceof HTMLElement) input.focus()
  })
}

/** @param {KeyboardEvent} event */
function shortcut(event) {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  const focused = document.activeElement
  const target = focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement ? focused.form : document.getElementById('product-edit')
  if (!(target instanceof HTMLFormElement)) return
  event.preventDefault()
  target.requestSubmit()
}

/** @param {DragEvent} event @param {string} id */
async function dropPhoto(event, id) {
  event.preventDefault()
  if (!dragging || dragging === id || dropBusy) return
  dropTarget = id
  dropId = dragging
  dragging = ''
  await tick()
  const dropForm = document.getElementById('photo-drop')
  if (dropForm instanceof HTMLFormElement) dropForm.requestSubmit()
}

onMount(() => {
  if (data.created) admin.saved()
  const details = document.getElementById('description')
  if (location.hash === '#description' && details instanceof HTMLDetailsElement) details.open = true
})
</script>

{#snippet remove(action, id, prompt, text, symbol = false)}
  <AdminForm {action} source={`delete-${id}`} {form} confirm={prompt}>
    {#snippet children(pending)}
      <input type="hidden" name="id" value={id} />
      {#if symbol}
        <button class="admin-button danger" type="submit" disabled={pending} aria-label={text}>Hapus{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
      {:else}
        <SaveButton {pending} label={text} danger />
      {/if}
    {/snippet}
  </AdminForm>
{/snippet}

<svelte:window onkeydown={shortcut} />

<div class="live-bar">
  <h1 class="visually-hidden">Ubah {product.name} {product.type}</h1>
  <a class="admin-text" href="/admin/products">‹ Katalog</a>
  <div class="live-bar-status">
    <span class="live-switch">Tampil <ProductSwitch id={product.id} name={product.name} field="published" value={product.published} {form} /></span>
    <span class="live-switch">Sorotan <ProductSwitch id={product.id} name={product.name} field="highlight" value={product.highlight} {form} /></span>
    {#if product.published}<a class="admin-text" href={`/p/${product.slug}`} target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
    {@render remove('?/delete', product.id, `Hapus produk ${product.name} beserta semua foto, varian, dan ukuran?`, 'Hapus produk')}
  </div>
</div>
<p class="live-hint muted">Halaman ini tampil seperti di web. Klik teks untuk mengubah, tombol di bawah foto dan varian untuk menambah, menggeser, atau menghapus.{#if !product.published} Produk ini sedang disembunyikan dari web.{/if}</p>

<article class="live-page live-product">
  <div class="live-overview">
    <section id="photos" class="admin-section" aria-label="Foto produk">
      <div class="live-gallery">
        {#if photos.length > 1}<button type="button" class="live-arrow" aria-label="Foto sebelumnya" onclick={() => showPhoto(-1)}>‹</button>{/if}
        <span class="live-photo"><ProductPhoto src={photo?.full} alt={photo ? `Foto ${photoIndex + 1}` : ''} width={photo?.width ?? 600} height={photo?.height ?? 800} eager /></span>
        {#if photos.length > 1}<button type="button" class="live-arrow" aria-label="Foto berikutnya" onclick={() => showPhoto(1)}>›</button>{/if}
      </div>
      <div class="live-tools">
        {#if photo}
          <span class="live-tag">{photoIndex === 0 ? 'Foto utama' : `Foto ${photoIndex + 1}`} · {photoIndex + 1}/{photos.length}</span>
          <div class="admin-actions">
            {#if photoIndex}
              <AdminForm action="?/photoMove" source={`primary-${photo.id}`} {form}>
                {#snippet children(pending)}
                  <input type="hidden" name="id" value={photo.id} />
                  <button class="admin-button" type="submit" name="direction" value="first" disabled={pending}>Jadikan utama</button>
                {/snippet}
              </AdminForm>
            {/if}
            <MoveButtons action="?/photoMove" id={photo.id} title={`foto ${photoIndex + 1}`} index={photoIndex} count={photos.length} {form} sideways />
            {@render remove('?/photoDelete', photo.id, `Hapus foto ${photoIndex + 1}?`, `Hapus foto ${photoIndex + 1}`, true)}
          </div>
          {#if photos.length > 1}
            <ol class="live-thumbs" aria-label="Pilih foto, seret untuk mengurutkan">
              {#each photos as item, index (item.id)}
                <li class:drop-target={dragging && dropTarget === item.id}
                  ondragover={(event) => { if (dragging && dragging !== item.id) { event.preventDefault(); dropTarget = item.id } }}
                  ondrop={(event) => dropPhoto(event, item.id)}>
                  <button type="button" aria-label={`Lihat foto ${index + 1}`} aria-pressed={index === photoIndex} draggable="true"
                    onclick={() => selectedPhoto = item.id}
                    ondragstart={(event) => { dragging = item.id; event.dataTransfer?.setData('text/plain', item.id) }}
                    ondragend={() => { dragging = ''; if (!dropId) dropTarget = '' }}>
                    {#if item.src}<img src={item.src} alt="" width="48" height="64" />{/if}
                  </button>
                </li>
              {/each}
            </ol>
          {/if}
        {/if}
        <ImageUpload product={product.id} label="+ Tambah foto" />
      </div>
      <AdminForm id="photo-drop" action="?/photoMove" source="photo-drop" {form} optimistic={() => {
        dropBusy = true
        return () => { dropBusy = false; dropId = ''; dropTarget = '' }
      }}>
        {#snippet children()}
          <input type="hidden" name="id" value={dropId} />
          <input type="hidden" name="target" value={dropTarget} />
        {/snippet}
      </AdminForm>
    </section>

    <section id="information" class="live-copy admin-section" aria-label="Teks produk">
      {#key revision}
        <AdminForm id="product-edit" errorId="product-edit-error" action="?/save" source="product" form={form === dismissed ? null : form} track>
          {#snippet children(pending, field, feedback, dirty)}
            <LiveCopy {product} {pending} {field} {feedback} />
            <EditorSave {pending} {dirty} oncancel={cancelEdit} message={productFeedback?.message} />
          {/snippet}
        </AdminForm>
      {/key}
    </section>
  </div>

  <section id="size-chart" class="live-section admin-section" aria-labelledby="size-heading">
    <h2 id="size-heading" class="live-summary"><span aria-hidden="true">›</span> Size Chart</h2>
    {#if !chartComplete}<p class="live-note">{chart.length ? 'Tabel tampil di web setelah semua kolom terisi.' : 'Belum ada size chart. Bagian ini tidak tampil di web.'}</p>{/if}
    <div class="live-chart" role="group" aria-label="Size chart">
      <div class="live-chart-head" aria-hidden="true"><span><b>Size</b><b>Product Size (up to)</b><b>Book Fit</b></span></div>
      {#snippet chartCells(row, field, feedback)}
        <input name="size" defaultValue={row?.size ?? ''} maxlength="16" required placeholder="Size" aria-label="Size" aria-invalid={field === 'size'} aria-describedby={field === 'size' ? feedback : undefined} />
        <input name="product_size" defaultValue={row?.product_size ?? ''} inputmode="decimal" maxlength="16" placeholder="–" aria-label="Product size" aria-invalid={field === 'product_size'} aria-describedby={field === 'product_size' ? feedback : undefined} />
        <input name="book_fit" defaultValue={row?.book_fit ?? ''} inputmode="decimal" maxlength="16" placeholder="–" aria-label="Book fit" aria-invalid={field === 'book_fit'} aria-describedby={field === 'book_fit' ? feedback : undefined} />
      {/snippet}
      {#each chart as row, index (row.id)}
        <div class="live-chart-row">
          <AdminForm action="?/chartSave" source={`chart-${row.id}`} {form} track>
            {#snippet children(pending, field, feedback, dirty)}
              <input type="hidden" name="id" value={row.id} />
              <div class="live-cells">
                {@render chartCells(row, field, feedback)}
                <span class="live-cell-save">{#if dirty || pending}<SaveButton {pending} />{/if}</span>
              </div>
            {/snippet}
          </AdminForm>
          <div class="admin-actions live-chart-tools">
            <MoveButtons action="?/chartMove" id={row.id} title={`ukuran ${row.size}`} {index} count={chart.length} {form} />
            {@render remove('?/chartDelete', row.id, `Hapus ukuran ${row.size}?`, `Hapus ukuran ${row.size}`, true)}
          </div>
        </div>
      {/each}
      <div class="live-chart-row is-new">
        <AdminForm action="?/chartAdd" source="chart-new" {form} track reset>
          {#snippet children(pending, field, feedback)}
            <div class="live-cells">
              {@render chartCells(null, field, feedback)}
              <span class="live-cell-save"><button class="admin-button" type="submit" disabled={pending}>+ Tambah ukuran</button></span>
            </div>
          {/snippet}
        </AdminForm>
      </div>
    </div>
  </section>

  <section id="variants" class="live-section admin-section" aria-labelledby="variants-heading">
    <h2 id="variants-heading" class="live-summary"><span aria-hidden="true">›</span> Available Pieces</h2>
    {#if !variants.length}<p class="live-note">Belum ada varian. Di web tampil “Varian segera hadir”.</p>{/if}
    <ul class="live-variants">
      {#each variants as variant, index (variant.id)}
        <li class="live-variant">
          <ProductPhoto src={variant.src} alt="" width={300} height={400} />
          <AdminForm action="?/variantSave" source={`variant-${variant.id}`} {form} track>
            {#snippet children(pending, field, feedback, dirty)}
              <input type="hidden" name="id" value={variant.id} />
              <p class="live-caption">
                <span class="live-grow"><input use:grow size="1" name="name" defaultValue={variant.name} maxlength="100" required placeholder="Nama varian" aria-label={`Nama varian ${index + 1}`} aria-invalid={field === 'name'} aria-describedby={field === 'name' ? feedback : undefined} /></span>
                <span class="live-size"><span aria-hidden="true">,</span> size <span class="live-grow"><input use:grow size="1" name="sizes" defaultValue={variant.sizes.join(', ')} maxlength="360" placeholder="–" aria-label={`Ukuran ${variant.name}, pisahkan dengan koma`} aria-invalid={field === 'sizes'} aria-describedby={field === 'sizes' ? feedback : undefined} /></span></span>
              </p>
              {#if dirty || pending}<SaveButton {pending} />{/if}
            {/snippet}
          </AdminForm>
          <AdminForm action="?/variantStatus" source={`status-${variant.id}`} {form}>
            {#snippet children(pending)}
              <input type="hidden" name="id" value={variant.id} />
              <select name="status" class="live-status" class:is-out={variant.status !== 'available'} value={variant.status} disabled={pending} aria-label={`Status ${variant.name}`}
                onchange={(event) => event.currentTarget.form?.requestSubmit()}>
                {#each Object.entries(statuses) as [key, label] (key)}<option value={key}>{label}</option>{/each}
              </select>
            {/snippet}
          </AdminForm>
          <div class="live-variant-tools">
            <ImageUpload product={product.id} variant={variant.id} label={variant.src ? 'Ganti foto' : '+ Foto'} />
            <div class="admin-actions">
              <MoveButtons action="?/variantMove" id={variant.id} title={variant.name} {index} count={variants.length} {form} sideways />
              {@render remove('?/variantDelete', variant.id, `Hapus varian ${variant.name} beserta fotonya?`, `Hapus varian ${variant.name}`, true)}
            </div>
          </div>
        </li>
      {/each}
      <li class="live-variant">
        {#if addingVariant}
          <AdminForm action="?/variantAdd" source="variant-new" {form} track reset>
            {#snippet children(pending, field, feedback)}
              <div class="live-new">
                <label>Nama varian <input name="name" maxlength="100" required aria-invalid={field === 'name'} aria-describedby={field === 'name' ? feedback : undefined} /></label>
                <label>Ukuran <input name="sizes" maxlength="360" placeholder="1, 2" aria-invalid={field === 'sizes'} aria-describedby={field === 'sizes' ? feedback : undefined} /></label>
                <div class="admin-actions">
                  <button class="admin-button primary" type="submit" disabled={pending}>Tambah</button>
                  <button class="admin-button" type="button" disabled={pending} onclick={() => addingVariant = false}>Batal</button>
                </div>
                <small class="muted">Foto varian bisa ditambah setelah ini.</small>
              </div>
            {/snippet}
          </AdminForm>
        {:else}
          <button type="button" class="live-add-tile" onclick={async () => { addingVariant = true; await tick(); /** @type {HTMLInputElement | null} */ (document.querySelector('.live-new input[name=name]'))?.focus() }}><span aria-hidden="true">+</span> Tambah varian</button>
        {/if}
      </li>
    </ul>
  </section>
</article>

<style>
.live-product { padding: clamp(20px, 4vw, 56px); }
.live-overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 4vw, 64px); align-items: start; }
.live-gallery { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; }
.live-photo { grid-column: 2; grid-row: 1; }
.live-photo > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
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
.live-copy { font-size: clamp(19px, 2.1vw, 25px); }
.live-section { margin-top: clamp(44px, 6vw, 80px); }
.live-chart { margin-top: 20px; display: grid; }
.live-chart-head, .live-chart-row { display: grid; grid-template-columns: minmax(0, 1fr) 170px; align-items: center; }
.live-chart-head > span:first-child, .live-cells { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) 88px; align-items: stretch; }
.live-chart-head b { padding: 14px; background: var(--bg-soft); border: 1px solid var(--line); margin: 0 0 0 -1px; font-weight: 400; text-align: center; }
.live-chart .live-cells > input { padding: 14px 8px; text-align: center; border-radius: 0; border: 1px solid var(--line); margin: -1px 0 0 -1px; }
.live-chart .live-cells > input:first-of-type { background: var(--bg-soft); }
.live-cell-save, .live-chart-tools { padding-inline: 8px; font: 14px var(--admin-font); }
.live-chart-tools { flex-wrap: nowrap; }
.live-chart .live-chart-row :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 9px; }
.live-chart .is-new { margin-top: 10px; grid-template-columns: 1fr; }
.live-chart .is-new .live-cells { grid-template-columns: repeat(3, minmax(0, 1fr)) 88px 170px; }
.live-chart .is-new .live-cell-save { grid-column: span 2; }
.live-chart .is-new .live-cells > input { border-style: dashed; background: #fff; margin: 0 0 0 -1px; }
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
.live-new { display: grid; gap: 10px; padding: 12px; border: 1px dashed var(--admin-field); border-radius: 4px; font: 14px/1.5 var(--admin-font); color: var(--admin-ink); }
@media (hover: hover) and (pointer: fine) {
  .live-add-tile:hover { background: #eeeef0; }
  .live-thumbs button:hover { opacity: 1; }
}
@media (max-width: 760px) {
  .live-overview { grid-template-columns: 1fr; }
  .live-gallery { max-width: 480px; width: 100%; margin-inline: auto; }
  .live-variants { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 14px; }
  .live-chart-head { display: none; }
  .live-chart-row { grid-template-columns: 1fr; gap: 6px; padding-block: 10px; border-bottom: 1px solid var(--line); }
  .live-cells, .live-chart .is-new .live-cells { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .live-cell-save, .live-chart .is-new .live-cell-save { grid-column: 1 / -1; padding: 6px 0 0; }
  .live-cell-save:empty { display: none; }
  .live-chart-tools { padding: 0; }
}
</style>

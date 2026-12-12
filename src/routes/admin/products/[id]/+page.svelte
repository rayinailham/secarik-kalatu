<script>
import { onMount, tick } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import EditorNav from '$lib/components/admin/EditorNav.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import ProductSwitch from '$lib/components/admin/ProductSwitch.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import ProductFields from '$lib/components/admin/ProductFields.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
import VariantStatus from '$lib/components/admin/VariantStatus.svelte'
import { useAdmin } from '$lib/components/admin/context'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const { product, photos, variants, chart } = $derived(data)
const admin = useAdmin()
let revision = $state(0)
let savingProduct = $state(false)
/** @type {typeof form} */
let dismissed = $state(null)
/** @type {import('$lib/components/admin/context').Feedback | null} */
const productFeedback = $derived(form !== dismissed && form?.source === 'product' && 'message' in form ? form : null)
/** @type {string | undefined} */
let draftName = $state()
/** @type {string | undefined} */
let draftType = $state()
let dragging = $state('')
let dropTarget = $state('')
let dropId = $state('')
let dropBusy = $state(false)

const sections = [
  { id: 'information', label: 'Informasi produk' }, { id: 'photos', label: 'Foto' },
  { id: 'variants', label: 'Varian' }, { id: 'size-chart', label: 'Ukuran & size chart' },
  { id: 'price', label: 'Harga' },
]

/** @param {HTMLFormElement} element */
function preview(element) {
  const fields = new FormData(element)
  draftName = String(fields.get('name') ?? '')
  draftType = String(fields.get('type') ?? '')
}
function cancelEdit() {
  draftName = draftType = undefined
  dismissed = form
  revision++
  tick().then(() => {
    const input = document.querySelector('#information input')
    if (input instanceof HTMLElement) input.focus()
  })
}

/** @param {Event} event */
function externalInput(event) {
  if (event.target instanceof HTMLInputElement) event.target.form?.dispatchEvent(new Event('input', { bubbles: true }))
}

/** @param {KeyboardEvent} event */
function shortcut(event) {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  const main = document.getElementById('product-edit')
  if (!(main instanceof HTMLFormElement)) return
  event.preventDefault()
  const focused = document.activeElement
  const selected = focused instanceof HTMLInputElement || focused instanceof HTMLTextAreaElement ? focused.form : null
  if (selected && selected !== main) selected.requestSubmit()
  else if (main.querySelector('.admin-save button[type=submit]:enabled')) main.requestSubmit()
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
onMount(() => { if (data.created) admin.saved() })
</script>

{#snippet remove(action, id, prompt, text)}
  <AdminForm {action} source={`delete-${id}`} {form} confirm={prompt}>
    {#snippet children(pending)}
      <input type="hidden" name="id" value={id} />
      <SaveButton {pending} label={text} danger />
    {/snippet}
  </AdminForm>
{/snippet}

<svelte:window onkeydown={shortcut} />

<div class="admin-heading"><h1>{product.name}</h1></div>
<EditorNav {sections} />

<div class="editor-layout">
<div class="admin-stack editor-main">
<section id="information" class="admin-panel admin-section" aria-labelledby="information-heading">
  <h2 id="information-heading">Informasi produk</h2>
  {#key revision}
    <AdminForm id="product-edit" errorId="product-edit-error" bind:pending={savingProduct} action="?/save" source="product" form={form === dismissed ? null : form} track onedit={preview}>
      {#snippet children(pending, field, feedback, dirty)}
        <ProductFields {product} {pending} {field} {feedback} showSizes={false} />
        <EditorSave {pending} {dirty} oncancel={cancelEdit} message={productFeedback?.message} />
      {/snippet}
    </AdminForm>
  {/key}
</section>

<section id="photos" class="admin-section admin-panel" aria-labelledby="photos-heading">
  <div class="admin-panel-head"><h2 id="photos-heading">Foto</h2></div>
  <ImageUpload product={product.id} label="Tambah foto produk" />
  {#if !photos.length}<p class="muted">Belum ada foto produk.</p>{/if}
  <ol class="admin-list photo-grid">
    {#each photos as photo, index (photo.id)}
      <li class="photo-item" class:drop-target={dragging && dropTarget === photo.id}
        ondragover={(event) => { if (dragging && dragging !== photo.id) { event.preventDefault(); dropTarget = photo.id } }}
        ondrop={(event) => dropPhoto(event, photo.id)}>
        {#if photo.src}
          <img src={photo.src} width="240" height="260" alt={`Foto produk ${index + 1}`}
            draggable="true" ondragstart={(event) => {
              dragging = photo.id
              event.dataTransfer?.setData('text/plain', photo.id)
            }} ondragend={() => { dragging = ''; if (!dropId) dropTarget = '' }} />
        {/if}
        <div class="photo-caption">
          <strong>{index === 0 ? 'Foto utama' : `Foto ${index + 1}`}</strong>
          {#if index}
            <AdminForm action="?/photoMove" source={`primary-${photo.id}`} {form}>
              {#snippet children(pending)}
                <input type="hidden" name="id" value={photo.id} />
                <button class="admin-text" type="submit" name="direction" value="first" disabled={pending}>Jadikan utama</button>
              {/snippet}
            </AdminForm>
          {/if}
          <MoveButtons action="?/photoMove" id={photo.id} title={`foto ${index + 1}`} {index} count={photos.length} {form} />
          {@render remove('?/photoDelete', photo.id, `Hapus foto ${index + 1}?`, 'Hapus foto')}
        </div>
      </li>
    {/each}
  </ol>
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

{#snippet variantFields(variant, field, feedback)}
  <label>Nama varian
    <input name="name" value={variant?.name ?? ''} maxlength="100" required aria-invalid={field === 'name'} aria-describedby={field === 'name' ? feedback : undefined} />
  </label>
  <label>Ukuran varian
    <input name="sizes" value={variant?.sizes.join(', ') ?? ''} maxlength="360" aria-invalid={field === 'sizes'} aria-describedby={field === 'sizes' ? feedback : undefined} />
    <small>Pisahkan dengan koma.</small>
  </label>
{/snippet}

<section id="variants" class="admin-section admin-panel" aria-labelledby="variants-heading">
  <h2 id="variants-heading">Varian</h2>
  {#if !variants.length}<p class="muted">Belum ada varian.</p>{/if}
  <ol class="admin-list">
    {#each variants as variant, index (variant.id)}
      <li class="variant-row">
        <div class="variant-photo">
          {#if variant.src}
            <img src={variant.src} width="60" height="65" alt="" />
          {:else}<span class="admin-thumb">Foto</span>{/if}
          <ImageUpload product={product.id} variant={variant.id} label={variant.src ? 'Ganti foto' : 'Tambah foto'} />
        </div>
        <AdminForm action="?/variantSave" source={`variant-${variant.id}`} {form} track>
          {#snippet children(pending, field, feedback)}
            <input type="hidden" name="id" value={variant.id} />
            <div class="inline-fields">
              {@render variantFields(variant, field, feedback)}
              <div><button class="admin-button" type="submit" disabled={pending}>Simpan varian</button></div>
            </div>
          {/snippet}
        </AdminForm>
        <div class="variant-controls">
          <VariantStatus id={variant.id} name={variant.name} status={variant.status} {form} />
          <div class="admin-actions">
            <MoveButtons action="?/variantMove" id={variant.id} title={variant.name} {index} count={variants.length} {form} />
            {@render remove('?/variantDelete', variant.id, `Hapus varian ${variant.name} beserta fotonya?`, 'Hapus varian')}
          </div>
        </div>
      </li>
    {/each}
  </ol>
  <div class="admin-panel">
    <h3>Varian baru</h3>
    <AdminForm action="?/variantAdd" source="variant-new" {form} track reset>
      {#snippet children(pending, field, feedback)}
        <div class="inline-fields">
          {@render variantFields(null, field, feedback)}
          <div><button class="admin-button" type="submit" disabled={pending}>Tambah varian</button></div>
        </div>
      {/snippet}
    </AdminForm>
  </div>
</section>

{#snippet chartFields(row, field, feedback)}
  <label>Ukuran
    <input name="size" value={row?.size ?? ''} maxlength="16" required aria-invalid={field === 'size'} aria-describedby={field === 'size' ? feedback : undefined} />
  </label>
  <label>Ukuran produk
    <input name="product_size" value={row?.product_size ?? ''} inputmode="decimal" maxlength="16" aria-invalid={field === 'product_size'} aria-describedby={field === 'product_size' ? feedback : undefined} />
  </label>
  <label>Ukuran buku
    <input name="book_fit" value={row?.book_fit ?? ''} inputmode="decimal" maxlength="16" aria-invalid={field === 'book_fit'} aria-describedby={field === 'book_fit' ? feedback : undefined} />
  </label>
{/snippet}

<section id="size-chart" class="admin-section admin-panel" aria-labelledby="size-heading">
  <h2 id="size-heading">Ukuran & size chart</h2>
  {#key revision}
    <label>Ukuran produk
      <input name="sizes" form="product-edit" disabled={savingProduct} value={product.sizes.join(', ')} maxlength="360" aria-invalid={productFeedback?.field === "sizes"} aria-describedby={productFeedback?.field === "sizes" ? "product-edit-error" : undefined} oninput={externalInput} />
      <small>Pisahkan dengan koma, misalnya S, M, L.</small>
    </label>
  {/key}
  <p class="help">Tabel tampil di web setelah semua ukuran produk dan buku terisi.</p>
  <ol class="admin-list">
    {#each chart as row, index (row.id)}
      <li class="admin-panel">
        <h3>{row.size}</h3>
        <AdminForm action="?/chartSave" source={`chart-${row.id}`} {form} track>
          {#snippet children(pending, field, feedback)}
            <input type="hidden" name="id" value={row.id} />
            <div class="admin-stack">
              {@render chartFields(row, field, feedback)}
              <div><button class="admin-button" type="submit" disabled={pending}>Simpan ukuran</button></div>
            </div>
          {/snippet}
        </AdminForm>
        <div class="admin-actions">
          <MoveButtons action="?/chartMove" id={row.id} title={row.size} {index} count={chart.length} {form} />
          {@render remove('?/chartDelete', row.id, `Hapus ukuran ${row.size}?`, 'Hapus ukuran')}
        </div>
      </li>
    {/each}
  </ol>
  <div class="admin-panel">
    <h3>Ukuran baru</h3>
    <AdminForm action="?/chartAdd" source="chart-new" {form} track reset>
      {#snippet children(pending, field, feedback)}
        <div class="admin-stack">
          {@render chartFields(null, field, feedback)}
          <div><button class="admin-button" type="submit" disabled={pending}>Tambah ukuran</button></div>
        </div>
      {/snippet}
    </AdminForm>
  </div>
</section>

<section id="price" class="admin-panel admin-section" aria-labelledby="price-heading">
  <h2 id="price-heading">Harga</h2>
  {#if 'price_text' in product}
    {#key revision}
      <label>Harga di katalog
        <input name="price_text" form="product-edit" disabled={savingProduct} value={product.price_text ?? ''} maxlength="40" placeholder="Rp85.000" aria-invalid={productFeedback?.field === "price_text"} aria-describedby={productFeedback?.field === "price_text" ? "product-edit-error" : undefined} oninput={externalInput} />
        <small>Kosongkan jika harga belum tersedia.</small>
      </label>
    {/key}
  {:else}
    <p class="muted">Kolom harga belum tersedia.</p>
  {/if}
</section>
</div>
<aside class="admin-stack editor-aside" aria-label="Status dan pratinjau">
  <section class="admin-panel">
    <h2>Status produk</h2>
    <div class="status-line"><span>Tampil</span><ProductSwitch id={product.id} name={product.name} field="published" value={product.published} {form} /></div>
    <div class="status-line"><span>Sorotan</span><ProductSwitch id={product.id} name={product.name} field="highlight" value={product.highlight} {form} /></div>
    <h3>Pratinjau katalog</h3>
    <div class="catalog-preview">
      <ProductPhoto src={photos[0]?.src} alt="" width={160} height={214} />
      <p>{draftName ?? product.name} {draftType ?? product.type}</p>
    </div>
    {#if product.published}<a class="admin-text" href={`/p/${product.slug}`} target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
  </section>
  <section class="admin-panel">
    <h2>Hapus produk</h2>
    <p class="muted">Foto, varian, dan ukuran produk ikut dihapus.</p>
    {@render remove('?/delete', product.id, `Hapus produk ${product.name} beserta semua foto, varian, dan ukuran?`, 'Hapus produk')}
  </section>
</aside>
</div>

<style>
.editor-layout { display: grid; gap: 16px; align-items: start; }
.status-line { display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid var(--admin-line); }
.catalog-preview { display: grid; justify-items: center; gap: 8px; font: 400 17px/1.3 var(--serif); text-align: center; }
.catalog-preview > :global(:is(img, .photo-pending)) { width: min(100%, 160px); aspect-ratio: 3 / 4; object-fit: cover; }
.photo-grid { grid-template-columns: repeat(auto-fill, minmax(min(145px, 100%), 1fr)); }
.photo-item { border: 1px solid var(--admin-line); border-radius: 8px; }
.photo-item img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 7px 7px 0 0; }
.photo-item.drop-target { outline: 2px solid var(--admin-copper); }
.photo-caption { padding: 8px; display: grid; gap: 5px; justify-items: start; }
.variant-row { display: grid; align-items: start; gap: 10px; padding: 14px 0; border-top: 1px solid var(--admin-line); }
.variant-photo { display: flex; gap: 10px; align-items: center; }
.variant-photo img { width: 56px; height: 60px; object-fit: cover; border-radius: 5px; }
.variant-controls { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; }
.inline-fields { display: grid; gap: 8px; }
@media (hover: hover) and (pointer: fine) { .photo-item img { cursor: grab; } }
@media (min-width: 768px) {
  .inline-fields { grid-template-columns: repeat(2, minmax(0, 1fr)) auto; align-items: start; }
  .inline-fields > div { padding-top: 25px; }
  .variant-row { grid-template-columns: 104px minmax(0, 1fr); gap: 8px 12px; }
  .variant-photo { grid-row: span 2; flex-direction: column; align-items: flex-start; }
}
@media (min-width: 1024px) {
  .editor-layout { grid-template-columns: minmax(0, 1fr) minmax(208px, 25%); }
  .editor-aside { position: sticky; top: calc(var(--admin-header-height) + 64px); max-height: calc(100dvh - var(--admin-header-height) - 74px); overflow-y: auto; padding: 3px; margin: -3px; }
}
</style>

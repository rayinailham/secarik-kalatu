<script>
import { onMount } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import ProductFields from '$lib/components/admin/ProductFields.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
import VariantStatus from '$lib/components/admin/VariantStatus.svelte'
import { useAdmin } from '$lib/components/admin/context'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const { product, photos, variants, chart } = $derived(data)
const admin = useAdmin()
onMount(() => { if (data.created) admin.saved() })
</script>

<a class="admin-text" href="/admin">‹ Produk</a>
<div class="admin-heading">
  <div>
    <h1>{product.name}</h1>
    <p class="muted">{product.published ? 'Terbit' : 'Draf'}</p>
  </div>
  {#if product.published}
    <a class="admin-text" href={`/p/${product.slug}`} target="_blank" rel="noopener">Lihat di web</a>
  {/if}
</div>

<nav class="admin-actions admin-jump" aria-label="Bagian produk">
  <a class="admin-button" href="#photos">Foto</a>
  <a class="admin-button" href="#variants">Varian</a>
  <a class="admin-button" href="#size-chart">Ukuran</a>
</nav>

<AdminForm action="?/save" source="product" {form} track>
  {#snippet children(pending, field, feedback)}
    <div class="admin-stack">
      <ProductFields {product} {pending} {field} {feedback} />
      <div class="admin-save"><SaveButton {pending} label="Simpan produk" /></div>
    </div>
  {/snippet}
</AdminForm>

{#snippet remove(action, id, prompt, text)}
  <AdminForm {action} source={`delete-${id}`} {form} confirm={prompt}>
    {#snippet children(pending)}
      <input type="hidden" name="id" value={id} />
      <SaveButton {pending} label={text} danger />
    {/snippet}
  </AdminForm>
{/snippet}

<section class="admin-section admin-stack" aria-labelledby="photos">
  <h2 id="photos">Foto produk</h2>
  <ImageUpload product={product.id} label="Tambah foto produk" />
  {#if !photos.length}<p class="muted">Belum ada foto produk.</p>{/if}
  <ol class="admin-list">
    {#each photos as photo, index (photo.id)}
      <li class="admin-panel">
        <div class="admin-list-title">
          {#if photo.src}<img src={photo.src} width="60" height="65" alt={`Foto produk ${index + 1}`} />{/if}
          <div>
            <h3>Foto {index + 1}</h3>
            {#if photo.width && photo.height}<p class="muted">{photo.width} × {photo.height} px</p>{/if}
          </div>
        </div>
        <div class="admin-actions">
          <MoveButtons action="?/photoMove" id={photo.id} title={`foto ${index + 1}`} {index} count={photos.length} {form} />
          {@render remove('?/photoDelete', photo.id, `Hapus foto ${index + 1}?`, 'Hapus foto')}
        </div>
      </li>
    {/each}
  </ol>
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

<section class="admin-section admin-stack" aria-labelledby="variants">
  <h2 id="variants">Varian</h2>
  {#if !variants.length}<p class="muted">Belum ada varian.</p>{/if}
  <ol class="admin-list">
    {#each variants as variant, index (variant.id)}
      <li class="admin-panel">
        <div class="admin-list-title">
          {#if variant.src}
            <img src={variant.src} width="60" height="65" alt="" />
          {:else}<span class="admin-thumb">Foto</span>{/if}
          <h3>{variant.name}</h3>
        </div>
        <VariantStatus id={variant.id} name={variant.name} status={variant.status} {form} />
        <AdminForm action="?/variantSave" source={`variant-${variant.id}`} {form} track>
          {#snippet children(pending, field, feedback)}
            <input type="hidden" name="id" value={variant.id} />
            <div class="admin-stack">
              {@render variantFields(variant, field, feedback)}
              <div><SaveButton {pending} label="Simpan varian" /></div>
            </div>
          {/snippet}
        </AdminForm>
        <ImageUpload product={product.id} variant={variant.id} label={variant.src ? 'Ganti foto varian' : 'Tambah foto varian'} />
        <div class="admin-actions">
          <MoveButtons action="?/variantMove" id={variant.id} title={variant.name} {index} count={variants.length} {form} />
          {@render remove('?/variantDelete', variant.id, `Hapus varian ${variant.name} beserta fotonya?`, 'Hapus varian')}
        </div>
      </li>
    {/each}
  </ol>
  <div class="admin-panel">
    <h3>Varian baru</h3>
    <AdminForm action="?/variantAdd" source="variant-new" {form} track reset>
      {#snippet children(pending, field, feedback)}
        <div class="admin-stack">
          {@render variantFields(null, field, feedback)}
          <div><SaveButton {pending} label="Tambah varian" /></div>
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

<section class="admin-section admin-stack" aria-labelledby="size-chart">
  <h2 id="size-chart">Tabel ukuran</h2>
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
              <div><SaveButton {pending} label="Simpan ukuran" /></div>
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
          <div><SaveButton {pending} label="Tambah ukuran" /></div>
        </div>
      {/snippet}
    </AdminForm>
  </div>
</section>

<div class="admin-section">
  {@render remove('?/delete', product.id, `Hapus produk ${product.name} beserta semua foto, varian, dan ukuran?`, 'Hapus produk')}
</div>

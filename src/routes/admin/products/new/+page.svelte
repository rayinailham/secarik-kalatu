<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorNav from '$lib/components/admin/EditorNav.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import ProductFields from '$lib/components/admin/ProductFields.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
let revision = $state(0)
let name = $state('')
let type = $state('')
/** @type {typeof form} */
let dismissed = $state(null)
const sections = [
  { id: 'information', label: 'Informasi produk' }, { id: 'photos', label: 'Foto' },
  { id: 'variants', label: 'Varian' }, { id: 'size-chart', label: 'Ukuran & size chart' }, { id: 'price', label: 'Harga' },
]

/** @param {HTMLFormElement} element */
function preview(element) {
  const values = new FormData(element)
  name = String(values.get('name') ?? '')
  type = String(values.get('type') ?? '')
}
</script>

<svelte:window onkeydown={(event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  const editor = document.getElementById('new-product')
  if (!(editor instanceof HTMLFormElement)) return
  event.preventDefault()
  if (editor.querySelector('.admin-save button[type=submit]:enabled')) editor.requestSubmit()
}} />

<div class="admin-heading"><h1>Tambah produk</h1></div>
<EditorNav {sections} />
<div class="new-layout">
  {#key revision}
    <AdminForm id="new-product" source="create" form={form === dismissed ? null : form} track onedit={preview}>
      {#snippet children(pending, field, feedback, dirty)}
        <div class="admin-stack">
          <section id="information" class="admin-panel admin-section">
            <h2>Informasi produk</h2>
            <ProductFields {pending} {field} {feedback} showSizes={false} />
          </section>
          <section id="photos" class="admin-panel admin-section">
            <h2>Foto</h2><p class="muted">Simpan draf untuk mengunggah foto.</p>
          </section>
          <section id="variants" class="admin-panel admin-section">
            <h2>Varian</h2><p class="muted">Simpan draf untuk menambahkan varian.</p>
          </section>
          <section id="size-chart" class="admin-panel admin-section">
            <h2>Ukuran & size chart</h2>
            <label>Ukuran produk
              <input name="sizes" maxlength="360" aria-invalid={field === 'sizes'} aria-describedby={field === 'sizes' ? feedback : undefined} />
              <small>Pisahkan dengan koma, misalnya S, M, L.</small>
            </label>
            <p class="muted">Tabel ukuran bisa diisi setelah draf tersimpan.</p>
          </section>
          <section id="price" class="admin-panel admin-section">
            <h2>Harga</h2>
            {#if data.priceSupported}
              <label>Harga di katalog
                <input name="price_text" maxlength="40" placeholder="Rp85.000" aria-invalid={field === 'price_text'} aria-describedby={field === 'price_text' ? feedback : undefined} />
                <small>Kosongkan jika harga belum tersedia.</small>
              </label>
            {:else}<p class="muted">Kolom harga belum tersedia.</p>{/if}
          </section>
          <EditorSave {pending} {dirty} message={form !== dismissed && form && 'message' in form ? form.message : undefined}
            oncancel={() => { revision++; dismissed = form; name = ''; type = '' }} />
        </div>
      {/snippet}
    </AdminForm>
  {/key}
  <aside class="admin-panel" aria-label="Status dan pratinjau">
    <h2>Pratinjau katalog</h2>
    <p class="muted">Produk baru disimpan sebagai draf.</p>
    <div class="new-preview"><ProductPhoto alt="" width={160} height={214} /><p>{name} {type}</p></div>
  </aside>
</div>

<style>
.new-layout { display: grid; gap: 16px; align-items: start; }
.new-preview { display: grid; justify-items: center; text-align: center; gap: 8px; font: 400 17px/1.3 var(--serif); }
.new-preview > :global(.photo-pending) { width: min(100%, 160px); }
@media (min-width: 1024px) {
  .new-layout { grid-template-columns: minmax(0, 1fr) minmax(208px, 25%); }
  aside { position: sticky; top: calc(var(--admin-header-height) + 64px); }
}
</style>

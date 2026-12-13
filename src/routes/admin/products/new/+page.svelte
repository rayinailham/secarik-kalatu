<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import LiveCopy from '$lib/components/admin/LiveCopy.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
let pending = $state(false)
const blank = $derived({ name: '', type: '', slug: '', desc_id: '', bullets: [], sizes: [], ...(data.priceSupported ? { price_text: '' } : {}) })
</script>

<svelte:window onkeydown={(event) => {
  if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 's') return
  const editor = document.getElementById('new-product')
  if (!(editor instanceof HTMLFormElement)) return
  event.preventDefault()
  editor.requestSubmit()
}} />

<div class="live-bar">
  <a class="admin-text" href="/admin/products">‹ Katalog</a>
  <div class="admin-actions">
    <a class="admin-button" href="/admin/products">Batal</a>
    <button class="admin-button primary" type="submit" form="new-product" disabled={pending}>Simpan draf{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
  </div>
</div>
<h1 class="new-title">Tambah produk</h1>
<p class="live-hint muted">Tulis langsung di halaman ini, tampilannya sama seperti di web. Lalu tekan <strong>Simpan draf</strong>. Produk disimpan tersembunyi dulu, setelah itu foto, varian, dan size chart bisa ditambah di halaman yang sama.</p>

<article class="live-page live-product">
  <div class="live-overview">
    <section aria-label="Foto produk">
      <span class="live-photo"><ProductPhoto alt="" width={600} height={800} /></span>
      <p class="live-note">Foto bisa diunggah setelah draf disimpan.</p>
    </section>
    <section id="information" class="live-copy" aria-label="Teks produk">
      <AdminForm id="new-product" errorId="new-product-error" source="create" {form} bind:pending track>
        {#snippet children(busy, field, feedback)}
          <LiveCopy product={blank} pending={busy} {field} {feedback} />
          <div class="new-save"><SaveButton pending={busy} label="Simpan draf" /></div>
        {/snippet}
      </AdminForm>
    </section>
  </div>
  <section class="live-section" aria-labelledby="new-size">
    <h2 id="new-size" class="live-summary"><span aria-hidden="true">›</span> Size Chart</h2>
    <p class="live-note">Size chart bisa diisi setelah draf disimpan.</p>
  </section>
  <section class="live-section" aria-labelledby="new-variants">
    <h2 id="new-variants" class="live-summary"><span aria-hidden="true">›</span> Available Pieces</h2>
    <p class="live-note">Varian bisa ditambah setelah draf disimpan.</p>
  </section>
</article>

<style>
.new-title { margin: 6px 0 4px; }
.new-save { margin-top: 24px; font: 15px var(--admin-font); }
</style>

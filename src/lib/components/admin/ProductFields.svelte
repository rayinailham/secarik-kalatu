<script>
import { untrack } from 'svelte'

/** @type {{ product?: { name: string, type: string, slug: string, desc_id: string, bullets: string[], sizes: string[] }, showSizes?: boolean, field?: string, feedback?: string, pending: boolean }} */
const { product, field, feedback, pending, showSizes = true } = $props()
let nextId = 0
let bullets = $state(untrack(() => (product?.bullets ?? []).map((value) => ({ id: nextId++, value }))))
let slug = $state(untrack(() => product?.slug ?? ''))

/** @param {number} index @param {number} offset */
function move(index, offset) {
  const next = bullets.slice()
  const row = next.splice(index, 1)[0]
  next.splice(index + offset, 0, row)
  bullets = next
}

/** @param {MouseEvent} event */
function edit(event) {
  event.currentTarget instanceof HTMLElement && event.currentTarget.closest('form')?.dispatchEvent(new Event('input', { bubbles: true }))
}
</script>

<div class="admin-stack">
  <label>Nama
    <input name="name" defaultValue={product?.name ?? ''} required maxlength="100" aria-invalid={field === 'name'} aria-describedby={field === 'name' ? feedback : undefined} />
  </label>
  <label>Jenis
    <input name="type" defaultValue={product?.type ?? ''} required maxlength="100" aria-invalid={field === 'type'} aria-describedby={field === 'type' ? feedback : undefined} />
  </label>
  <label>Slug
    <input name="slug" bind:value={slug} required maxlength="80" pattern="[a-z0-9\-]+" autocomplete="off" autocapitalize="off" spellcheck="false" aria-invalid={field === 'slug'} aria-describedby={field === 'slug' ? feedback : undefined} />
    <small>{product ? 'Mengubah slug membuat tautan produk lama berhenti berlaku.' : 'Alamat produk di web. Gunakan huruf kecil, angka, dan tanda hubung.'}</small>
    {#if product && slug !== product.slug}<small class="field-error">Tautan baru: /p/{slug}</small>{/if}
  </label>
  <label id="description" class="admin-section">Deskripsi (Indonesia)
    <textarea name="desc_id" rows="5" maxlength="4000" required defaultValue={product?.desc_id ?? ''} aria-invalid={field === 'desc_id'} aria-describedby={field === 'desc_id' ? feedback : undefined}></textarea>
  </label>
  {#if showSizes}<label>Ukuran
    <input name="sizes" defaultValue={product?.sizes.join(', ') ?? ''} maxlength="360" aria-invalid={field === 'sizes'} aria-describedby={field === 'sizes' ? feedback : undefined} />
    <small>Pisahkan dengan koma, misalnya S, M, L.</small>
  </label>
  {/if}
  <div class="admin-stack" role="group" aria-label="Poin deskripsi bahasa Inggris">
    <h3>Poin deskripsi (Inggris)</h3>
    {#each bullets as bullet, index (bullet.id)}
      <div class="admin-panel">
        <label>Poin {index + 1}
          <input name="bullets" maxlength="300" bind:value={bullet.value} aria-invalid={field === 'bullets'} aria-describedby={field === 'bullets' ? feedback : undefined} />
        </label>
        <div class="admin-actions">
          <button class="admin-button" type="button" aria-label={`Naikkan poin ${index + 1}`} disabled={pending || !index} onclick={(event) => { move(index, -1); edit(event) }}><span class="admin-symbol" aria-hidden="true">↑</span></button>
          <button class="admin-button" type="button" aria-label={`Turunkan poin ${index + 1}`} disabled={pending || index === bullets.length - 1} onclick={(event) => { move(index, 1); edit(event) }}><span class="admin-symbol" aria-hidden="true">↓</span></button>
          <button class="admin-button danger" type="button" disabled={pending} aria-label={`Hapus poin ${index + 1}`} onclick={(event) => { edit(event); bullets.splice(index, 1) }}>Hapus</button>
        </div>
      </div>
    {/each}
    <div><button class="admin-button" type="button" disabled={pending || bullets.length >= 20} onclick={(event) => { bullets.push({ id: nextId++, value: '' }); edit(event) }}>Tambah poin</button></div>
  </div>
</div>

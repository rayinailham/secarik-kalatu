<script>
// The catalog as the web shows it. Order and switches are a draft, saved automatically, shown on the web
// after Publikasikan. Products are edited on their own page.
import { invalidateAll } from '$app/navigation'
import { onMount, untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import DraftForm from '$lib/components/admin/DraftForm.svelte'
import Switch from '$lib/components/admin/Switch.svelte'
import Price from '$lib/components/Price.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import { touch, useAdmin } from '$lib/components/admin/context'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const admin = useAdmin()
const FORM = 'catalog-edit'
onMount(() => { if (data.deleted) admin.saved() })
const start = () => data.products.map((product) => ({ ...product }))
let products = $state(untrack(start))
const json = $derived(JSON.stringify(products.map(({ id, published, highlight }) => ({ id, published, highlight }))))
$effect(() => {
  json
  touch(FORM)
})
let saving = $state(false)
const hidden = $derived(products.filter((product) => !product.published).length)
const time = (/** @type {string} */ value) => new Date(value).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(() => { products = start() })
  }
})

/** @param {number} index @param {number} offset */
function move(index, offset) {
  const [item] = products.splice(index, 1)
  products.splice(index + offset, 0, item)
}
</script>

<DraftForm id={FORM} draftKey="catalog" source="catalog" {form} savedAt={data.savedAt} bind:pending={saving} ondiscard={invalidateAll}>
  {#snippet children()}
    <input type="hidden" name="draft" value={json} />
  {/snippet}
</DraftForm>

<div class="live-bar">
  <h1>Katalog</h1>
  <a class="admin-button primary" href="/admin/products/new">+ Tambah produk</a>
</div>
<p class="live-hint muted">Urutan dan tampilan sama seperti katalog di web. {products.length} produk{#if hidden}, {hidden} tidak tampil di web (pudar){/if}. Urutan dan tombol di bawah tiap produk tersimpan otomatis sebagai draf, baru berlaku di web setelah <strong>Publikasikan</strong>. Judul katalog diubah di <a class="admin-text" href="/admin/tampilan">Tampilan toko</a>.</p>

{#if data.newDrafts.length}
  <section class="live-drafts" aria-labelledby="new-drafts">
    <h2 id="new-drafts">Draf produk baru</h2>
    <p class="muted">Belum tampil di web. Buka untuk melanjutkan, lalu Publikasikan.</p>
    <ul>
      {#each data.newDrafts as draft (draft.id)}
        <li><a class="admin-button" href={`/admin/products/${draft.id}`}>{draft.name || 'Produk tanpa nama'}</a> <small class="muted">disimpan {time(draft.savedAt)}</small></li>
      {/each}
    </ul>
  </section>
{/if}

<section class="live-page live-catalog" aria-labelledby="catalog-heading">
  <h2 id="catalog-heading">{data.catalog.title}</h2>
  {#if data.catalog.intro}<p class="live-intro">{data.catalog.intro}</p>{/if}
  <ul class="live-grid">
    {#each products as product, index (product.id)}
      {@const href = `/admin/products/${product.id}`}
      <li class:is-hidden={!product.published}>
        <a class="live-card" {href} aria-label={`Edit ${product.name} ${product.type}`}>
          <span class="live-card-photo">
            <ProductPhoto src={product.thumb} alt="" />
            <span class="live-flags">
              {#if !product.published}<span class="live-flag">Tidak tampil</span>{/if}
              {#if product.published && product.highlight}<span class="live-flag">Di carousel</span>{/if}
              {#if product.drafted}<span class="live-flag is-draft">Ada draf</span>{/if}
            </span>
          </span>
          <span class="live-caption-line">{product.name} {product.type}</span>
          {#if product.priceText}<span class="live-price-line"><Price now={product.priceText} old={product.priceOldText} /></span>{/if}
        </a>
        <div class="live-card-tools">
          <a class="admin-button primary live-edit" {href}>Edit produk</a>
          <span class="live-row">Tampil di web <Switch bind:checked={product.published} label={`Tampilkan ${product.name} di web`} disabled={saving} /></span>
          <span class="live-row">Masuk carousel <Switch bind:checked={product.highlight} label={`Masukkan ${product.name} ke carousel beranda`} disabled={saving} /></span>
          <span class="live-row">Urutan
            <span class="admin-actions">
              <button type="button" class="admin-button" disabled={saving || index === 0} aria-label={`Geser ${product.name} ke depan`} onclick={() => move(index, -1)}><span aria-hidden="true">‹</span> Depan</button>
              <button type="button" class="admin-button" disabled={saving || index === products.length - 1} aria-label={`Geser ${product.name} ke belakang`} onclick={() => move(index, 1)}>Belakang <span aria-hidden="true">›</span></button>
            </span>
          </span>
          <AdminForm action={`/admin/products/${product.id}?/delete`} source={`delete-${product.id}`} {form} confirm={`Hapus produk ${product.name} dari web dan admin, beserta semua foto dan variannya?`}>
            {#snippet children(pending)}
              <button class="admin-text danger live-delete" type="submit" disabled={pending || saving}>Hapus produk{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
            {/snippet}
          </AdminForm>
        </div>
      </li>
    {/each}
    <li>
      <a class="live-add-card" href="/admin/products/new"><span aria-hidden="true">+</span> Tambah produk</a>
    </li>
  </ul>
</section>

<style>
.live-catalog { padding: clamp(36px, 6vw, 80px) clamp(20px, 4vw, 56px); }
.live-catalog h2 { margin: 0 0 clamp(32px, 5vw, 64px); text-align: center; font-size: clamp(35px, 4.2vw, 54px); }
.live-intro { max-width: 54ch; text-align: center; margin: -16px auto 40px; }
.live-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(40px, 6vw, 80px) clamp(20px, 6vw, 88px); max-width: 900px; list-style: none; margin: 0 auto; padding: 0; }
.live-grid > li:last-child:nth-child(odd) { grid-column: 1 / -1; width: calc((100% - clamp(20px, 6vw, 88px)) / 2); justify-self: center; }
.live-card { display: block; container-type: inline-size; text-align: center; }
.live-card-photo { position: relative; display: block; }
.live-card-photo > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.live-flags { position: absolute; left: 8px; top: 8px; display: flex; flex-wrap: wrap; gap: 4px; }
.live-flag { padding: 2px 8px; border-radius: 4px; background: #fff; color: var(--admin-ink); font: 600 12px/1.6 var(--admin-font); }
.live-flag.is-draft { background: #fbeee4; color: #8a532e; }
.is-hidden .live-card { opacity: .5; }
/* wraps instead of cutting: unlike the web, the last product here is never alone on its row */
.live-caption-line { display: block; margin-top: clamp(12px, 2vw, 20px); font-size: min(clamp(19px, 2.8vw, 30px), 12cqi); line-height: 1.3; text-wrap: balance; }
.live-price-line { display: block; margin-top: 4px; font-size: 17px; }
/* one labelled row per control, so every button says what it does */
.live-card-tools { display: grid; gap: 6px; max-width: 300px; margin: 14px auto 0; font: 14px/1.4 var(--admin-font); color: var(--admin-ink); }
.live-card-tools :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 10px; }
.live-edit { justify-content: center; }
.live-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 44px; padding: 0 2px; border-bottom: 1px solid var(--admin-line); }
.live-row .admin-actions { gap: 4px; }
.live-card-tools > :global(form) { justify-self: center; }
.live-card-tools :global(.live-delete) { justify-self: center; margin-top: 4px; color: var(--admin-error); font-size: 13px; }
.live-drafts { margin: 0 0 24px; padding: 16px 20px; border: 1px dashed var(--admin-field); border-radius: 8px; background: #fff; font: 14px/1.5 var(--admin-font); color: var(--admin-ink); }
.live-drafts h2 { margin: 0; font: 600 16px var(--admin-font); }
.live-drafts p { margin: 2px 0 10px; }
.live-drafts ul { display: flex; flex-wrap: wrap; gap: 8px 16px; list-style: none; margin: 0; padding: 0; }
.live-add-card { display: grid; place-content: center; justify-items: center; gap: 6px; aspect-ratio: 3 / 4; border: 1px dashed var(--admin-field); border-radius: 4px; background: var(--admin-paper); color: var(--admin-ink); font: 600 15px var(--admin-font); }
.live-add-card span { font-size: 40px; font-weight: 400; line-height: 1; }
@media (hover: hover) and (pointer: fine) {
  .live-card:hover { opacity: .9; }
  .is-hidden .live-card:hover { opacity: .65; }
  .live-add-card:hover { background: #eeeef0; }
}
</style>

<script>
// The catalog as the web shows it. Order and switches wait in the browser until Simpan.
import { onMount, untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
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
/** @type {typeof form} */
let dismissed = $state(null)
const message = $derived(form !== dismissed && form?.source === 'catalog' && 'message' in form ? form.message : undefined)
const hidden = $derived(products.filter((product) => !product.published).length)

function reset() {
  products = start()
  dismissed = form
  touch(FORM)
}
let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(reset)
  }
})

/** @param {number} index @param {number} offset */
function move(index, offset) {
  const [item] = products.splice(index, 1)
  products.splice(index + offset, 0, item)
}
</script>

<AdminForm id={FORM} action="?/save" source="catalog" form={form === dismissed ? null : form} track bind:pending={saving}>
  {#snippet children(pending, _field, _feedback, dirty)}
    <input type="hidden" name="draft" value={json} />
    <EditorSave {pending} {dirty} {message} oncancel={reset} />
  {/snippet}
</AdminForm>

<div class="live-bar">
  <h1>Katalog</h1>
  <a class="admin-button primary" href="/admin/products/new">+ Tambah produk</a>
</div>
<p class="live-hint muted">Urutan dan tampilan sama seperti katalog di web, perubahan baru dikirim saat Simpan. {products.length} produk{#if hidden}, {hidden} disembunyikan (tampil pudar, tidak muncul di web){/if}. Judul katalog diubah di <a class="admin-text" href="/admin/tampilan">Tampilan toko</a>.</p>

<section class="live-page live-catalog" aria-labelledby="catalog-heading">
  <h2 id="catalog-heading">{data.catalog.title}</h2>
  {#if data.catalog.intro}<p class="live-intro">{data.catalog.intro}</p>{/if}
  <ul class="live-grid">
    {#each products as product, index (product.id)}
      {@const href = `/admin/products/${product.id}`}
      <li class:is-hidden={!product.published}>
        <a class="live-card" {href} aria-label={`Ubah ${product.name} ${product.type}`}>
          <span class="live-card-photo">
            <ProductPhoto src={product.thumb} alt="" />
            {#if !product.published}<span class="live-flag">Disembunyikan</span>{:else if product.highlight}<span class="live-flag">Sorotan</span>{/if}
          </span>
          <span class="live-caption-line">{product.name} {product.type}</span>
          {#if product.priceText}<span class="live-price-line"><Price now={product.priceText} old={product.priceOldText} /></span>{/if}
        </a>
        <div class="live-card-tools">
          <a class="admin-button primary" {href}>Ubah</a>
          <button type="button" class="admin-button" disabled={saving || index === 0} aria-label={`Geser ${product.name} ke depan`} onclick={() => move(index, -1)}><span class="admin-symbol" aria-hidden="true">‹</span></button>
          <button type="button" class="admin-button" disabled={saving || index === products.length - 1} aria-label={`Geser ${product.name} ke belakang`} onclick={() => move(index, 1)}><span class="admin-symbol" aria-hidden="true">›</span></button>
          <span class="live-switch">Tampil <Switch bind:checked={product.published} label={`Tampilkan ${product.name} di web`} disabled={saving} /></span>
          <span class="live-switch">Sorotan <Switch bind:checked={product.highlight} label={`Sorot ${product.name}`} disabled={saving} /></span>
          <AdminForm action={`/admin/products/${product.id}?/delete`} source={`delete-${product.id}`} {form} confirm={`Hapus produk ${product.name} beserta semua foto, varian, dan ukuran?`}>
            {#snippet children(pending)}
              <button class="admin-button danger" type="submit" disabled={pending || saving} aria-label={`Hapus ${product.name}`}>Hapus{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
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
.live-flag { position: absolute; left: 8px; top: 8px; padding: 2px 8px; border-radius: 4px; background: #fff; color: var(--admin-ink); font: 600 12px/1.6 var(--admin-font); }
.is-hidden .live-card { opacity: .5; }
/* wraps instead of cutting: unlike the web, the last product here is never alone on its row */
.live-caption-line { display: block; margin-top: clamp(12px, 2vw, 20px); font-size: min(clamp(19px, 2.8vw, 30px), 12cqi); line-height: 1.3; text-wrap: balance; }
.live-price-line { display: block; margin-top: 4px; font-size: 17px; }
.live-card-tools { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 4px 8px; margin-top: 12px; font: 13px/1.4 var(--admin-font); color: var(--admin-ink); }
.live-card-tools :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 10px; }
.live-add-card { display: grid; place-content: center; justify-items: center; gap: 6px; aspect-ratio: 3 / 4; border: 1px dashed var(--admin-field); border-radius: 4px; background: var(--admin-paper); color: var(--admin-ink); font: 600 15px var(--admin-font); }
.live-add-card span { font-size: 40px; font-weight: 400; line-height: 1; }
@media (hover: hover) and (pointer: fine) {
  .live-card:hover { opacity: .9; }
  .is-hidden .live-card:hover { opacity: .65; }
  .live-add-card:hover { background: #eeeef0; }
}
</style>

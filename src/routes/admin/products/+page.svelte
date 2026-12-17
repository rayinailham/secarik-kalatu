<script>
import { onMount } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import ProductSwitch from '$lib/components/admin/ProductSwitch.svelte'
import Price from '$lib/components/Price.svelte'
import ProductPhoto from '$lib/components/ProductPhoto.svelte'
import { useAdmin } from '$lib/components/admin/context'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const admin = useAdmin()
onMount(() => { if (data.deleted) admin.saved() })
const hidden = $derived(data.products.filter((product) => !product.published).length)
</script>

<div class="live-bar">
  <h1>Katalog</h1>
  <a class="admin-button primary" href="/admin/products/new">+ Tambah produk</a>
</div>
<p class="live-hint muted">Urutan dan tampilan sama seperti katalog di web. {data.products.length} produk{#if hidden}, {hidden} disembunyikan (tampil pudar, tidak muncul di web){/if}. Judul katalog diubah di <a class="admin-text" href="/admin/tampilan">Tampilan toko</a>.</p>

<section class="live-page live-catalog" aria-labelledby="catalog-heading">
  <h2 id="catalog-heading">{data.catalog.title}</h2>
  {#if data.catalog.intro}<p class="live-intro">{data.catalog.intro}</p>{/if}
  <ul class="live-grid">
    {#each data.products as product, index (product.id)}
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
          <MoveButtons action="?/move" id={product.id} title={product.name} {index} count={data.products.length} {form} sideways />
          <span class="live-switch">Tampil <ProductSwitch id={product.id} name={product.name} field="published" value={product.published} {form} /></span>
          <span class="live-switch">Sorotan <ProductSwitch id={product.id} name={product.name} field="highlight" value={product.highlight} {form} /></span>
          <AdminForm action={`/admin/products/${product.id}?/delete`} source={`delete-${product.id}`} {form} confirm={`Hapus produk ${product.name} beserta semua foto, varian, dan ukuran?`}>
            {#snippet children(pending)}
              <button class="admin-button danger" type="submit" disabled={pending} aria-label={`Hapus ${product.name}`}>Hapus{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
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

<script>
import { onMount } from 'svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import ProductSwitch from '$lib/components/admin/ProductSwitch.svelte'
import { useAdmin } from '$lib/components/admin/context'
/** @typedef {import('./$types').PageData['products'][number]} Product */
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const admin = useAdmin()
onMount(() => { if (data.deleted) admin.saved() })

let query = $state('')
let filter = $state('Semua')
/** @type {{ label: string, match: (p: Product) => boolean }[]} */
const tabs = [
  { label: 'Semua', match: () => true },
  { label: 'Tampil', match: (product) => product.published },
  { label: 'Disembunyikan', match: (product) => !product.published },
  { label: 'Belum ada foto', match: (product) => !product.thumb },
]
const showPrice = $derived(data.products.some((product) => product.priceText !== undefined))
const visible = $derived(data.products.filter((product) => tabs.find((tab) => tab.label === filter)?.match(product) &&
  product.name.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))))
</script>

<div class="admin-heading">
  <h1>Daftar produk</h1>
  <a class="admin-button primary" href="/admin/products/new">Tambah produk</a>
</div>
<div class="catalog-admin">
  <div class="filters" role="group" aria-label="Filter produk">
    {#each tabs as tab (tab.label)}
      <button type="button" aria-pressed={filter === tab.label} onclick={() => filter = tab.label}>
        {tab.label} <span>{data.products.filter(tab.match).length}</span>
      </button>
    {/each}
  </div>
  <div class="search">
    <label>Cari nama produk <input type="search" bind:value={query} /></label>
  </div>
  {#if visible.length}
    <table class="products" aria-label="Daftar produk">
      <thead><tr>
        <th scope="col">Produk</th><th scope="col">Varian</th>{#if showPrice}<th scope="col">Harga</th>{/if}
        <th scope="col">Tampil</th><th scope="col">Sorotan</th><th scope="col">Urutan</th><th scope="col">Aksi</th>
      </tr></thead>
      <tbody>
        {#each visible as product (product.id)}
          {@const href = `/admin/products/${product.id}`}
          <tr>
            <th scope="row">
              <a class="admin-list-title row-link" href={href}>
                {#if product.thumb}<img src={product.thumb} alt="" width="56" height="60" />{:else}<span class="admin-thumb">Foto</span>{/if}
                <span>{product.name}<small class="muted">{product.type}</small></span>
              </a>
            </th>
            <td><span class="cell-label">Varian</span><span>{product.available} tersedia · {product.booked} dibooking · {product.sold} terjual</span></td>
            {#if showPrice}<td><span class="cell-label">Harga</span><span>{product.priceText?.trim() || 'Belum diisi'}</span></td>{/if}
            <td><span class="cell-label">Tampil</span><ProductSwitch id={product.id} name={product.name} field="published" value={product.published} {form} /></td>
            <td><span class="cell-label">Sorotan</span><ProductSwitch id={product.id} name={product.name} field="highlight" value={product.highlight} {form} /></td>
            <td><span class="cell-label">Urutan</span><MoveButtons action="?/move" id={product.id} title={product.name} index={data.products.indexOf(product)} count={data.products.length} {form} /></td>
            <td>
              <div class="admin-actions">
                <a class="admin-text edit" href={href} aria-label={`Ubah ${product.name}`}>Ubah</a>
                {#if product.published}<a class="admin-text" href={`/p/${product.slug}`} target="_blank" rel="noopener" aria-label={`Lihat ${product.name} di web`}>Lihat ↗</a>{/if}
              </div>
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  {:else}
    <p class="empty muted">Tidak ada produk yang cocok.</p>
  {/if}
</div>

<style>
.catalog-admin { background: #fff; border: 1px solid var(--admin-line); border-radius: 8px; }
.filters { display: flex; flex-wrap: wrap; gap: 0 8px; padding-inline: 12px; border-bottom: 1px solid var(--admin-line); }
.filters button { min-height: 44px; padding: 7px 9px; border-bottom: 2px solid transparent; }
.filters button span { color: var(--admin-muted); padding-left: 3px; font-variant-numeric: tabular-nums; }
.filters button[aria-pressed=true] { border-color: var(--admin-copper); color: var(--admin-copper); font-weight: 650; }
.filters button:hover { background: var(--admin-paper); }
.search { padding: 14px 16px; }
.search label { max-width: 360px; }
.products { width: 100%; border-collapse: collapse; text-align: left; }
.products th, .products td { padding: 10px; border-top: 1px solid var(--admin-line); }
.products thead th { font-weight: 650; background: var(--admin-paper); }
.products th:first-child, .products td:first-child { padding-left: 16px; }
.products th:last-child, .products td:last-child { padding-right: 16px; }
.products td:last-child { white-space: nowrap; }
.products td:nth-last-child(2) { min-width: 110px; }
.products tr:hover td, .products tr:hover th[scope=row] { background: #fafafa; }
.products tbody tr { position: relative; }
.row-link { min-width: 145px; min-height: 44px; }
.row-link::after { content: ''; position: absolute; inset: 0; }
.products :is(td:last-child, :global(.admin-form)) { position: relative; z-index: 1; }
.row-link small { display: block; font-weight: 400; }
.cell-label { display: none; }
.edit { font-weight: 650; }
.empty { padding: 16px; }
@media (width < 1024px) {
  .products, .products tbody { display: block; }
  .products thead { position: absolute; clip-path: inset(50%); width: 1px; height: 1px; overflow: hidden; white-space: nowrap; }
  .products tbody { display: grid; padding: 0 12px 12px; gap: 10px; }
  .products tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); border: 1px solid var(--admin-line); border-radius: 8px; padding: 8px 10px; }
  .products tbody th:first-child, .products tbody td { padding: 4px; border: 0; }
  .products tbody th, .products td:first-of-type { grid-column: 1 / -1; }
  .products td:last-child { display: flex; align-items: flex-end; }
  .cell-label { display: block; color: var(--admin-muted); font-size: 12px; font-weight: 550; }
}
</style>

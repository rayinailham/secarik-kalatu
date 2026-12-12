<script>
/** @type {{ data: import('./$types').PageData }} */
const { data } = $props()
const stats = $derived([
  { label: 'Produk tampil', value: data.products.filter((product) => product.published).length },
  { label: 'Produk disembunyikan', value: data.products.filter((product) => !product.published).length },
  { label: 'Varian tersedia', value: data.products.reduce((sum, product) => sum + product.available, 0) },
  { label: 'Varian dibooking', value: data.products.reduce((sum, product) => sum + product.booked, 0) },
  { label: 'Varian terjual', value: data.products.reduce((sum, product) => sum + product.sold, 0) },
])
const tasks = $derived(data.products.flatMap((product) => [
  ...(!product.thumb ? [{ id: 'photos', label: 'Tambah foto' }] : []),
  ...(!product.available && !product.booked && !product.sold ? [{ id: 'variants', label: 'Tambah varian' }] : []),
  ...(!product.hasDescription ? [{ id: 'description', label: 'Isi deskripsi' }] : []),
  ...(product.priceText !== undefined && !product.priceText?.trim() ? [{ id: 'price', label: 'Isi harga' }] : []),
].map((task) => ({ ...task, product }))))
</script>

<div class="admin-heading">
  <h1>Ringkasan toko</h1>
  <a class="admin-button primary" href="/admin/products">Kelola produk</a>
</div>
<dl class="stats">
  {#each stats as stat (stat.label)}
    <div class="admin-panel"><dt>{stat.label}</dt><dd>{stat.value}</dd></div>
  {/each}
</dl>
<section class="admin-panel">
  <div class="admin-panel-head">
    <h2>Perlu dilengkapi</h2>
    {#if tasks.length}<p class="muted">{tasks.length} tugas tersisa</p>{/if}
  </div>
  {#if tasks.length}
    <ul class="tasks">
      {#each tasks as { product, id, label } (`${product.id}-${id}`)}
        <li>
          <a href={`/admin/products/${product.id}#${id}`}>
            <strong>{product.name} <span class="muted">{product.type}</span></strong>
            <span>{label} <span aria-hidden="true">›</span></span>
          </a>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="muted">{data.products.length ? 'Semua produk sudah lengkap.' : 'Belum ada produk.'}</p>
  {/if}
</section>

<style>
.stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 0 0 20px; }
.stats div { display: flex; flex-direction: column-reverse; gap: 3px; }
dt { color: var(--admin-muted); }
dd { margin: 0; font-size: 29px; font-weight: 650; font-variant-numeric: tabular-nums; }
.tasks { list-style: none; margin: 0; padding: 0; }
.tasks li { border-top: 1px solid var(--admin-line); }
.tasks a { display: flex; justify-content: space-between; align-items: center; gap: 8px 12px; flex-wrap: wrap; min-height: 44px; padding: 8px 4px; }
.tasks a:hover { background: var(--admin-paper); }
.tasks strong { font-weight: 600; }
.tasks strong span { font-weight: 400; }
@media (min-width: 820px) { .stats { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
</style>

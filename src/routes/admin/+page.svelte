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
const lanes = $derived([
  { id: 'photos', title: 'Foto', action: 'Tambah foto', hint: 'Tanpa foto, web menampilkan “foto menyusul”.', done: 'Semua produk sudah ada foto.', needs: (/** @type {any} */ p) => !p.thumb },
  { id: 'variants', title: 'Varian', action: 'Tambah varian', hint: 'Dipilih pembeli sebelum pesan lewat WA.', done: 'Semua produk sudah ada varian.', needs: (/** @type {any} */ p) => !p.available && !p.booked && !p.sold },
  { id: 'price', title: 'Harga', action: 'Isi harga', hint: 'Opsional, hanya tampil kalau diisi.', optional: true, done: 'Semua produk sudah ada harga.', needs: (/** @type {any} */ p) => p.priceText !== undefined && !p.priceText?.trim() },
  { id: 'description', title: 'Deskripsi', action: 'Isi deskripsi', hint: 'Teks singkat di halaman produk.', done: '', needs: (/** @type {any} */ p) => !p.hasDescription },
].map((lane) => ({ ...lane, products: data.products.filter(lane.needs) }))
  .filter((lane) => lane.id !== 'description' || lane.products.length))
const taskCount = $derived(lanes.reduce((sum, lane) => sum + (lane.optional ? 0 : lane.products.length), 0))
// price is optional, so it never blocks a product from counting as complete
const complete = $derived(data.products.filter((product) => lanes.every((lane) => lane.optional || !lane.needs(product))).length)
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
<section class="admin-panel" aria-labelledby="todo-heading">
  <div class="admin-panel-head">
    <div>
      <h2 id="todo-heading">Perlu dilengkapi</h2>
      {#if data.products.length}<p class="muted">{complete} dari {data.products.length} produk lengkap · {taskCount} tugas tersisa</p>{/if}
    </div>
    {#if data.products.length}
      <div class="progress" aria-hidden="true"><span style:width={`${(complete / data.products.length) * 100}%`}></span></div>
    {/if}
  </div>
  {#if !data.products.length}
    <p class="muted">Belum ada produk.</p>
  {:else}
    <div class="lanes">
      {#each lanes as lane (lane.id)}
        <section class="lane" aria-labelledby={`lane-${lane.id}`}>
          <header>
            <h3 id={`lane-${lane.id}`}>{lane.title}{#if lane.optional} (opsional){/if}</h3>
            <span class="count" aria-label={`${lane.products.length} produk`}>{lane.products.length}</span>
          </header>
          <p class="hint">{lane.hint}</p>
          {#if lane.products.length}
            <ul>
              {#each lane.products as product (product.id)}
                <li>
                  <a href={`/admin/products/${product.id}#${lane.id}`} aria-label={`${lane.action}: ${product.name} ${product.type}`}>
                    {#if product.thumb}<img src={product.thumb} alt="" width="32" height="36" loading="lazy" />{:else}<span class="thumb" aria-hidden="true">{product.name[0]}</span>{/if}
                    <span class="name"><strong>{product.name}</strong> <span class="muted">{product.type}</span></span>
                    <span class="go" aria-hidden="true">›</span>
                  </a>
                </li>
              {/each}
            </ul>
          {:else}
            <p class="done">{lane.done}</p>
          {/if}
        </section>
      {/each}
    </div>
  {/if}
</section>

<style>
.stats { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin: 0 0 20px; }
.stats div { display: flex; flex-direction: column-reverse; gap: 3px; }
dt { color: var(--admin-muted); }
dd { margin: 0; font-size: 29px; font-weight: 650; font-variant-numeric: tabular-nums; }
.progress { width: min(220px, 100%); height: 6px; border-radius: 6px; background: #ebebee; overflow: hidden; }
.progress span { display: block; height: 100%; background: var(--admin-ink); border-radius: inherit; }
.lanes { display: grid; gap: 12px; }
.lane { display: flex; flex-direction: column; gap: 10px; min-width: 0; padding: 14px; background: var(--admin-paper); border: 1px solid var(--admin-line); border-radius: 8px; }
.lane header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.count { min-width: 26px; padding: 1px 8px; border: 1px solid var(--admin-line); border-radius: 20px; background: #fff; text-align: center; font-size: 13px; font-weight: 600; font-variant-numeric: tabular-nums; }
.hint { color: var(--admin-muted); font-size: 13px; min-height: 3em; }
@media (max-width: 719px) { .hint { min-height: 0; } }
.lane ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.lane a { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 6px 10px 6px 6px; background: #fff; border: 1px solid var(--admin-line); border-radius: 6px; transition: background-color 120ms var(--ease-out), transform 120ms var(--ease-out); }
.lane a:active { transform: scale(0.98); }
.lane img, .thumb { width: 32px; height: 36px; flex: 0 0 auto; border-radius: 4px; object-fit: cover; background: #ebebee; }
.thumb { display: grid; place-items: center; color: var(--admin-muted); font-size: 13px; font-weight: 600; }
.name { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.name strong { font-weight: 600; }
.go { color: var(--admin-muted); font-size: 18px; line-height: 1; }
.done { padding: 12px; border: 1px dashed var(--admin-line); border-radius: 6px; color: var(--admin-muted); text-align: center; }
@media (hover: hover) and (pointer: fine) { .lane a:hover { background: #eeeef0; } }
@media (prefers-reduced-motion: reduce) { .lane a { transition: none; } }
@media (min-width: 720px) { .lanes { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (min-width: 1180px) { .lanes { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
@media (min-width: 820px) { .stats { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
</style>

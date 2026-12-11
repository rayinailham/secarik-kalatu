<script>
import { onMount } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import { useAdmin } from '$lib/components/admin/context'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const admin = useAdmin()
onMount(() => { if (data.deleted) admin.saved() })
</script>

<div class="admin-heading">
  <h1>Produk</h1>
  <a class="admin-button primary" href="/admin/products/new">Tambah produk</a>
</div>
{#if !data.products.length}<p class="muted">Belum ada produk.</p>{/if}
<ul class="admin-list">
  {#each data.products as product, index (product.id)}
    <li class="admin-panel">
      <div class="admin-list-title">
        {#if product.thumb}
          <img width="60" height="65" src={product.thumb} alt="" />
        {:else}<span class="admin-thumb">Foto</span>{/if}
        <div>
          <h2><a class="admin-text" href={`/admin/products/${product.id}`}>{product.name}</a></h2>
          <p class="muted">{product.type}</p>
        </div>
      </div>
      <div class="admin-actions">
        {#each [{ key: 'published', label: 'Terbit', value: product.published }, { key: 'highlight', label: 'Sorotan', value: product.highlight }] as toggle (toggle.key)}
          <AdminForm action="?/toggle" source={`${toggle.key}-${product.id}`} {form}>
            {#snippet children(pending)}
              <input type="hidden" name="id" value={product.id} />
              <input type="hidden" name="field" value={toggle.key} />
              <input type="hidden" name="value" value={String(!toggle.value)} />
              <button type="submit" class="admin-button" aria-pressed={toggle.value} aria-label={`${toggle.label} ${product.name}`} disabled={pending}>
                {toggle.key === 'published' && !toggle.value ? 'Draf' : toggle.label}
                {#if toggle.value}<span class="admin-symbol" aria-hidden="true">✓</span>{/if}
                {#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}
              </button>
            {/snippet}
          </AdminForm>
        {/each}
        <MoveButtons action="?/move" id={product.id} title={product.name} {index} count={data.products.length} {form} />
        {#if product.published}
          <a class="admin-text" href={`/p/${product.slug}`} target="_blank" rel="noopener" aria-label={`Lihat ${product.name} di web`}>Lihat di web</a>
        {/if}
      </div>
    </li>
  {/each}
</ul>

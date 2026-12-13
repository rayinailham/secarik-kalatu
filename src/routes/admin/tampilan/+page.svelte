<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import ImageUpload from '$lib/components/admin/ImageUpload.svelte'
import ProductSwitch from '$lib/components/admin/ProductSwitch.svelte'
import { storefrontSections } from '$lib/data/storefront'

/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const store = $derived(data.storefront)
let revision = $state(0)
let savingCopy = $state(false)
/** @type {typeof form} */
let dismissed = $state(null)
/** @type {import('$lib/components/admin/context').Feedback | null} */
const feedback = $derived(form !== dismissed && form?.source === 'storefront' && 'message' in form ? form : null)
</script>

<div class="admin-heading"><h1>Tampilan toko</h1></div>
{#key revision}
  <AdminForm id="storefront-copy" action="?/save" source="storefront" errorId="storefront-error" bind:pending={savingCopy} form={form === dismissed ? null : form} track>
    {#snippet children(pending, _field, _feedback, dirty)}
      <EditorSave {pending} {dirty} message={feedback?.message}
        oncancel={() => { dismissed = form; revision++ }} />
    {/snippet}
  </AdminForm>
  <div class="admin-stack">
    {#each storefrontSections as section (section.title)}
      <section class="admin-panel" aria-label={section.title}>
        <div class="admin-panel-head">
          <h2>{section.title}</h2>
          <a class="admin-text" href={section.id && (section.id !== 'highlights' || (store.showHighlights && data.products.some((product) => product.published && product.highlight))) ? `/#${section.id}` : '/'} target="_blank" rel="noopener">Lihat bagian ini di web ↗</a>
        </div>
        {#if section.fields.length}
          <div class="cms-fields">
            {#each section.fields as [key, label, max, optional] (key)}
              {@const text = String(store[key])}
              {@const invalid = feedback?.field === key}
              <label class:wide={max >= 200}>
                {label}
                {#if max >= 200 && !key.endsWith('Alt')}
                  <textarea name={key} form="storefront-copy" disabled={savingCopy} rows="2" maxlength={max} required={!optional} defaultValue={text} aria-invalid={invalid} aria-describedby={invalid ? "storefront-error" : undefined} oninput={track}></textarea>
                {:else}
                  <input name={key} form="storefront-copy" disabled={savingCopy} maxlength={max} required={!optional} defaultValue={text} aria-invalid={invalid} aria-describedby={invalid ? "storefront-error" : undefined} oninput={track} />
                {/if}
              </label>
            {/each}
          </div>
        {/if}
        {#if section.id === 'highlights'}
          <label class="check"><input type="checkbox" name="showHighlights" form="storefront-copy" disabled={savingCopy} checked={store.showHighlights} onchange={track} /> Tampilkan carousel sorotan</label>
          <div class="admin-panel-head">
            <h3>Produk dalam sorotan</h3>
            <a class="admin-text" href="/admin/products">Atur urutan produk</a>
          </div>
          {#if data.products.length}
            <ul class="cms-products">
              {#each data.products as product (product.id)}
                <li>
                  <span><strong>{product.name}</strong>{#if !product.published} <small class="muted">Disembunyikan</small>{/if}</span>
                  <ProductSwitch id={product.id} name={product.name} field="highlight" value={product.highlight} {form} />
                </li>
              {/each}
            </ul>
          {:else}<p class="muted">Belum ada produk.</p>{/if}
        {/if}
        {#if section.image}
          {@const image = store[section.image]}
          <div class="cms-media">
            {#if image.src}<img src={image.src} width={image.width} height={image.height} alt="" />{/if}
            <ImageUpload kind={section.image} label={section.image === 'og' ? 'Ganti gambar sosial' : 'Ganti foto'} />
          </div>
        {/if}
      </section>
    {/each}
  </div>
{/key}

<script module>
/** @param {Event} event */
function track(event) {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
    event.target.form?.dispatchEvent(new Event('input', { bubbles: true }))
  }
}
</script>

<style>
.cms-fields { display: grid; gap: 14px; }
.admin-panel .check { display: flex; align-items: center; gap: 8px; min-height: 44px; cursor: pointer; }
.check input { width: 19px; height: 19px; accent-color: var(--admin-ink); }
.cms-products { margin: 0; padding: 0; list-style: none; }
.cms-products li { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1px solid var(--admin-line); }
.cms-media { display: flex; flex-wrap: wrap; gap: 16px; align-items: center; }
.cms-media img { width: 136px; height: 96px; object-fit: cover; border-radius: 6px; background: var(--admin-paper); }
@media (min-width: 768px) {
  .cms-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .wide { grid-column: 1 / -1; }
}
</style>

<script>
// Product text edited in place: same type and layout as the public product page, fields look like the text itself.
import { tick, untrack } from 'svelte'
import { grow } from './grow'
import { slugify } from '$lib/slug'
import { formatTyping, oldPriceTooLow, rupiah } from '$lib/price'

/** @type {{ product: { name: string, type: string, slug: string, desc_id: string, bullets: string[], sizes: string[], price_text?: string | null, price_old_text?: string | null }, fresh?: boolean, field?: string, feedback?: string, pending: boolean }} */
const { product, fresh, field, feedback, pending } = $props()
let nextId = 0
let name = $state(untrack(() => product.name))
let type = $state(untrack(() => product.type))
let price = $state(untrack(() => product.price_text ?? ''))
let priceOld = $state(untrack(() => product.price_old_text ?? ''))
let slug = $state(untrack(() => product.slug))
// A new product gets its address from name + type until the slug is typed by hand.
const isNew = untrack(() => fresh ?? !product.slug)
let slugTyped = untrack(() => !isNew || (Boolean(product.slug) && product.slug !== slugify(`${product.name} ${product.type}`)))
$effect(() => { if (!slugTyped) slug = slugify(`${name} ${type}`) })
let bullets = $state(untrack(() => product.bullets.map((value) => ({ id: nextId++, value }))))
/** @type {HTMLUListElement | undefined} */
let list = $state()
/** @type {HTMLDetailsElement | undefined} */
let more = $state()
// Open "Detail lain" when the server rejects one of its fields; never close it on re-render.
$effect(() => { if (more && (isNew || field === 'slug' || field === 'desc_id' || field === 'sizes')) more.open = true })
const invalid = (/** @type {string} */ key) => ({ 'aria-invalid': field === key, 'aria-describedby': field === key ? feedback : undefined })

/** @param {Element | null | undefined} element */
function changed(element) {
  element?.closest('form')?.dispatchEvent(new Event('input', { bubbles: true }))
}

/** A price written as rupiah on blur counts as an edit too. @param {Event} event */
/** Rp shows up as soon as a digit is typed (deleting is left alone so a dot or Rp can be removed by hand).
 * @param {InputEvent & { currentTarget: HTMLInputElement }} event @param {(text: string) => void} set */
function typing(event, set) {
  const input = event.currentTarget
  if (!event.inputType?.startsWith('insert')) return
  const { text, caret } = formatTyping(input.value, input.selectionStart ?? input.value.length)
  if (text === input.value) return
  input.value = text
  input.setSelectionRange(caret, caret)
  set(text)
  if (input.parentElement) input.parentElement.dataset.value = text
}

async function settle(event) {
  const input = /** @type {Element} */ (event.currentTarget)
  await tick()
  changed(input)
}

/** @param {number} index @param {number} offset */
function move(index, offset) {
  const next = bullets.slice()
  next.splice(index + offset, 0, next.splice(index, 1)[0])
  bullets = next
  changed(list)
}

/** @param {number} at */
async function addBullet(at) {
  if (bullets.length >= 20) return
  bullets.splice(at, 0, { id: nextId++, value: '' })
  changed(list)
  await tick()
  list?.querySelectorAll('textarea')[at]?.focus()
}

/** @param {number} index */
async function removeBullet(index) {
  bullets.splice(index, 1)
  changed(list)
  await tick()
  const rest = list?.querySelectorAll('textarea')
  rest?.[Math.max(0, index - 1)]?.focus()
}
</script>

<div class="live-title" role="group" aria-label="Judul produk">
  <span class="live-grow"><input use:grow size="1" name="name" bind:value={name} required maxlength="100" placeholder="Nama" aria-label="Nama produk" {...invalid('name')} /></span>
  <span class="live-grow"><input use:grow size="1" name="type" bind:value={type} required maxlength="100" placeholder="Jenis" aria-label="Jenis produk" {...invalid('type')} /></span>
</div>
{#if 'price_text' in product}
  <p id="price" class="live-price admin-section">
    {#if 'price_old_text' in product}
      <span class="live-price-old"><span class="live-grow"><input use:grow size="1" name="price_old_text" bind:value={priceOld} oninput={(event) => typing(event, (text) => { priceOld = text })} onblur={(event) => { priceOld = rupiah(priceOld); settle(event) }} maxlength="40" placeholder="+ harga coret" aria-label="Harga coret (harga sebelum diskon), opsional" {...invalid('price_old_text')} /></span></span>
    {/if}
    <span class="live-grow"><input use:grow size="1" name="price_text" bind:value={price} oninput={(event) => typing(event, (text) => { price = text })} onblur={(event) => { price = rupiah(price); settle(event) }} maxlength="40" placeholder="+ harga" aria-label="Harga, opsional" {...invalid('price_text')} /></span>
    {#if priceOld && !price}<small class="live-note">Harga coret tampil kalau harga juga diisi.</small>
    {:else if oldPriceTooLow(price, priceOld)}<small class="live-note field-error">Harga coret (harga sebelum diskon) harus lebih tinggi dari harga.</small>{/if}
  </p>
{/if}
{#if bullets.length}
  <ul class="live-bullets" lang="en" bind:this={list}>
    {#each bullets as bullet, index (bullet.id)}
      <li>
        <span class="live-grow block">
          <textarea use:grow name="bullets" rows="1" cols="1" maxlength="300" bind:value={bullet.value} placeholder="Tulis poin…" aria-label={`Poin ${index + 1}`} {...invalid('bullets')}
            onkeydown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); addBullet(index + 1) }
              else if (event.key === 'Backspace' && !bullet.value && bullets.length > 1) { event.preventDefault(); removeBullet(index) }
            }}></textarea>
        </span>
        <span class="live-row-tools" role="group" aria-label={`Atur poin ${index + 1}`}>
          <button type="button" class="admin-button" onpointerdown={(event) => event.preventDefault()} aria-label={`Naikkan poin ${index + 1}`} disabled={pending || !index} onclick={() => move(index, -1)}><span class="admin-symbol" aria-hidden="true">↑</span></button>
          <button type="button" class="admin-button" onpointerdown={(event) => event.preventDefault()} aria-label={`Turunkan poin ${index + 1}`} disabled={pending || index === bullets.length - 1} onclick={() => move(index, 1)}><span class="admin-symbol" aria-hidden="true">↓</span></button>
          <button type="button" class="admin-button danger" onpointerdown={(event) => event.preventDefault()} aria-label={`Hapus poin ${index + 1}`} disabled={pending} onclick={() => removeBullet(index)}><span class="admin-symbol" aria-hidden="true">×</span></button>
        </span>
      </li>
    {/each}
  </ul>
{:else}
  <p class="live-note">Belum ada poin. Di web tampil deskripsi dari “Detail lain”.</p>
{/if}
<button type="button" class="admin-button live-add" disabled={pending || bullets.length >= 20} onclick={() => addBullet(bullets.length)}>+ Tambah poin</button>

<details id="description" class="live-more admin-section" bind:this={more}>
  <summary>Detail lain <span class="muted">alamat web, teks Google, urutan ukuran</span></summary>
  <div class="admin-stack">
    <label>Alamat web (slug)
      <input name="slug" bind:value={slug} oninput={() => slugTyped = true} required maxlength="80" pattern="[a-z0-9\-]+" autocomplete="off" autocapitalize="off" spellcheck="false" {...invalid('slug')} />
      {#if isNew}
        <small>Alamat produk di web: /p/{slug || '…'}. Terisi otomatis dari nama dan jenis.</small>
      {:else}
        <small>Alamat produk di web. Mengubahnya membuat tautan lama berhenti berlaku.</small>
        {#if slug !== product.slug}<small class="field-error">Tautan baru: /p/{slug}</small>{/if}
      {/if}
    </label>
    <label>Deskripsi untuk Google & share link
      <textarea name="desc_id" rows="4" maxlength="4000" required defaultValue={product.desc_id} {...invalid('desc_id')}></textarea>
      <small>Teks singkat yang muncul di hasil Google dan saat link produk dibagikan (WhatsApp, Instagram). Di halaman produk hanya tampil kalau poin kosong.</small>
    </label>
    <label>Urutan ukuran
      <input name="sizes" defaultValue={product.sizes.join(', ')} maxlength="360" {...invalid('sizes')} />
      <small>Opsional, tidak tampil di web. Dipakai tombol “Urutkan menurut size” di Available Pieces, misalnya S, M, L. Kosong = urut abjad/angka.</small>
    </label>
  </div>
</details>

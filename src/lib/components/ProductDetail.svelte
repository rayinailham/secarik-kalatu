<script>
import { getContext, onDestroy } from 'svelte'
import { whatsappLink } from '../contact'
import { useScrollMotion } from '../motion/useScrollMotion'
import ProductPhoto from './ProductPhoto.svelte'
import VariantPreview from './VariantPreview.svelte'

/** @typedef {Awaited<ReturnType<typeof import('../server/public-data').loadProducts>>[number]} Product */
/** @type {{ product: Product, settings: import('../contact').Settings }} */
const { product, settings } = $props()
const title = $derived(`${product.name} ${product.type}`)
let photoIndex = $state(0)
/** @type {HTMLDivElement} */
let track
/** @type {HTMLDialogElement | undefined} */
let picker = $state()
/** @type {() => import('lenis').default | null} */
const getLenis = getContext('lenis')
onDestroy(() => { if (picker?.open) getLenis()?.start() })
const ask = $derived(whatsappLink(settings.whatsapp, `hai kak! aku mau tanya soal ${title}`))
/** @type {Product['variants'][number] | null} */
let selectedVariant = $state(null)
let animatePreview = $state(false)
/** @type {HTMLUListElement | undefined} */
let variants = $state()
const sizeChart = $derived.by(() => {
  const chart = product.sizeChart
  if (chart?.rows.length && chart.rows.every((row) =>
    [row.size, row.product, row.bookFit].every((value) => value != null && String(value).trim() !== ''),
  )) return chart
  return null
})

/** @param {number} direction */
function movePhoto(direction) {
  const count = product.photos.length
  showPhoto((photoIndex + direction + count) % count)
}

/** @param {number} index */
function showPhoto(index) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  track.scrollTo({ left: index * track.clientWidth, behavior: reduced ? 'instant' : 'smooth' })
}

useScrollMotion((reveal) => {
  if (variants) reveal(variants.children, { start: 90, batch: 2, stagger: 0.08 })
})
</script>

<article class="product shell">
  <a href="/#catalog" data-sveltekit-keepfocus class="product__back">‹ Catalog</a>
  <div class="product__overview">
    <div class="product__gallery" role="group" aria-label={`Foto ${title}`}>
      <div class="product__track" bind:this={track} data-lenis-prevent-horizontal
        onscroll={() => photoIndex = Math.round(track.scrollLeft / track.clientWidth)}>
        {#each product.photos as photo, index}
          <div class="product__photo">
            <ProductPhoto src={photo} alt={`${title}, foto ${index + 1}`} {...product.dimensions[index]} eager={!index} />
          </div>
        {:else}
          <div class="product__photo"><ProductPhoto alt={title} /></div>
        {/each}
      </div>
      {#if product.photos.length > 1}
        <button class="product__prev" type="button" aria-label="Foto sebelumnya" onclick={() => movePhoto(-1)}>‹</button>
        <button class="product__next" type="button" aria-label="Foto berikutnya" onclick={() => movePhoto(1)}>›</button>
        <div class="product__dots">
          {#each product.photos as _, index}
            <button type="button" aria-label={`Lihat foto ${index + 1}`} aria-current={index === photoIndex ? 'true' : undefined} onclick={() => showPhoto(index)}></button>
          {/each}
        </div>
      {/if}
    </div>
    <div class="product__copy">
      <h1 id="product-heading" tabindex="-1">{title}</h1>
      {#if product.priceText}<p class="product__price">{product.priceText}</p>{/if}
      {#if product.bullets.length}
        <ul lang="en">
          {#each product.bullets as bullet}
            <li>{bullet}</li>
          {/each}
        </ul>
      {:else}
        <p>{product.descId}</p>
      {/if}
      <div class="product__order">
        {#if product.variants.length}
          <button type="button" class="product__order-button" aria-haspopup="dialog" onclick={(event) => {
            event.currentTarget.focus({ preventScroll: true })
            getLenis()?.stop()
            picker?.showModal()
          }}>Pesan via WhatsApp</button>
        {:else}
          <a class="product__order-button" href={ask} target="_blank" rel="noopener noreferrer">Pesan via WhatsApp</a>
        {/if}
      </div>
    </div>
  </div>

  {#if sizeChart}
    <details class="product__section" open>
      <summary><span aria-hidden="true">›</span> Size Chart</summary>
      <div class="product__table">
        <table>
          <caption class="visually-hidden">Size Chart {title}</caption>
          <thead>
            <tr>
              <th scope="col">Size</th>
              {#each sizeChart.columns as column (column)}
                <th scope="col">{column}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each sizeChart.rows as row (row.id)}
              <tr><th scope="row">{row.size}</th><td>{row.product}</td><td>{row.bookFit}</td></tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
  {/if}

  <details class="product__section" open>
    <summary><span aria-hidden="true">›</span> Available Pieces</summary>
    {#if product.variants.length}
      <ul bind:this={variants} class="product__variants">
        {#each product.variants as variant (variant.id)}
          <li>
            <button type="button" class="product__variant" aria-haspopup="dialog" onclick={(event) => {
              event.currentTarget.focus({ preventScroll: true })
              animatePreview = event.detail > 0
              selectedVariant = variant
            }}>
              <ProductPhoto src={variant.thumbnail} alt="" width={300} height={400} />
              <span>{variant.name}{#if variant.sizes.length}, size {variant.sizes.join(', ')}{/if}</span>
              {#if variant.status !== 'available'}
                <small class="product__status" lang="en">{variant.status}</small>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <div class="product__empty">
        <p>Varian segera hadir.</p>
        <a class="product__contact" href={ask} target="_blank" rel="noopener noreferrer">Tanya MinKala</a>
      </div>
    {/if}
  </details>
  {#if product.variants.length}
    <dialog bind:this={picker} class="product__picker" aria-labelledby="picker-title" data-lenis-prevent
      onclose={() => { if (!selectedVariant) getLenis()?.start() }}>
      <header>
        <h2 id="picker-title">Pilih varian</h2>
        <button type="button" aria-label="Tutup pilihan varian" onclick={() => picker?.close()}>×</button>
      </header>
      {#each product.variants as variant (variant.id)}
        <button type="button" class="product__choice" onclick={(event) => {
          picker?.close()
          getLenis()?.start()
          animatePreview = event.detail > 0
          selectedVariant = variant
        }}>
          <span>{variant.name}{#if variant.sizes.length}, size {variant.sizes.join(', ')}{/if}</span>
          {#if variant.status !== 'available'}<small lang="en">{variant.status}</small>{/if}
        </button>
      {/each}
    </dialog>
  {/if}
  {#if selectedVariant}
    <VariantPreview {product} {settings} variant={selectedVariant} animateOpen={animatePreview} onClose={() => selectedVariant = null} />
  {/if}
</article>

<style>
.product__status { font-size: 14px; color: #8a532e; }
.product { padding-block: 24px clamp(64px, 10vw, 128px); }
.product__back { display: inline-flex; min-height: 44px; align-items: center; margin-bottom: clamp(24px, 5vw, 64px); font-size: 22px; }
.product__overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.product__gallery { position: relative; min-width: 0; }
.product__track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
.product__photo { flex: 0 0 100%; scroll-snap-align: start; }
.product__photo > :global(:is(img, .photo-pending)), .product__variant > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.product__gallery > button { position: absolute; top: 50%; margin-top: -22px; width: 44px; height: 44px; padding: 0; font-size: 34px; line-height: 1; background: var(--bg); border-radius: 50%; }
.product__prev { left: 12px; }
.product__next { right: 12px; }
.product__dots { display: flex; flex-wrap: wrap; justify-content: center; }
.product__dots button { width: 44px; height: 44px; display: grid; place-items: center; }
.product__dots button::before { content: ''; width: 8px; height: 8px; border: 1px solid var(--ink); border-radius: 50%; }
.product__dots [aria-current]::before { background: var(--ink); }
.product__order { margin-top: 24px; }
.product__order-button { display: inline-flex; align-items: center; justify-content: center; min-height: 48px; padding: 8px 24px; background: #854a28; color: #fff; border-radius: 4px; }
.product__picker { width: min(420px, calc(100% - 32px)); max-height: 74dvh; padding: 18px; border: 1px solid var(--line); border-radius: 8px; color: var(--ink); overscroll-behavior: contain; }
.product__picker::backdrop { background: rgb(35 22 15 / .5); }
.product__picker header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
.product__picker h2 { font: 400 26px/1.2 'Fraunces', var(--serif); margin: 0; }
.product__picker header button { min-width: 44px; min-height: 44px; font-size: 26px; }
.product__choice { display: flex; justify-content: space-between; align-items: center; gap: 8px; width: 100%; min-height: 44px; border-top: 1px solid var(--line); text-align: start; }
@media (min-width: 701px) {
  .product__copy { position: sticky; top: 32px; }
}
h1 { margin: 0 0 24px; }
.product__copy { font-size: clamp(19px, 2.1vw, 25px); }
.product__copy ul { margin: 0; padding-left: 1.15em; }
.product__copy li + li { margin-top: 12px; }
.product__copy p { margin: 0; }
.product__copy .product__price { margin: -14px 0 16px; }
.product__section { margin-top: clamp(48px, 7vw, 88px); }
summary { display: flex; gap: 12px; align-items: center; min-height: 44px; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary > span { display: inline-block; transition: transform 180ms var(--ease-out); }
details[open] > summary > span { transform: rotate(90deg); }
.product__variants { list-style: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px; padding: 0; margin: 28px 0 0; }
.product__variant { display: block; width: 100%; padding: 0; font-size: 20px; line-height: 1.3; text-align: center; text-wrap: balance; }
.product__variant > :global(:is(img, .photo-pending)) { margin-bottom: 12px; }
.product__empty { margin-top: 20px; }
.product__contact { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 8px 20px; border: 1px solid var(--ink); }
.product__table { overflow-x: auto; margin-top: 24px; }
table { width: 100%; border-collapse: collapse; text-align: center; }
th, td { padding: 16px; border: 1px solid var(--line); font-weight: 400; }
th { background: var(--bg-soft); }
a, button, summary { transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover, summary:hover { opacity: 0.9; } }
@media (max-width: 700px) {
  .product__overview { grid-template-columns: 1fr; }
  .product__gallery { margin-inline: calc(-1 * var(--gutter)); }
  .product__gallery > button { display: none; }
  .product__order { position: fixed; z-index: 4; bottom: 0; inset-inline: 0; margin: 0; background: var(--bg); border-top: 1px solid var(--line); padding: 8px max(16px, env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)); }
  .product__order-button { width: 100%; }
  .product { padding-bottom: calc(124px + env(safe-area-inset-bottom)); }
  :global(body:has(.product__order) .footer) { padding-bottom: calc(65px + env(safe-area-inset-bottom)); }
  .product__variants { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 14px; }
  .product__variant { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { a, button, summary, summary > span { transition: none; } }
</style>

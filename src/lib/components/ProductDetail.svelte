<script>
import { whatsappLink } from '../contact'
import { deriveVariantSizes, filterAndSortVariants } from '../variant-filter'
import Price from './Price.svelte'
import ProductPhoto from './ProductPhoto.svelte'
import VariantPreview from './VariantPreview.svelte'

/** @typedef {Awaited<ReturnType<typeof import('../server/public-data').loadProducts>>[number]} Product */
/** @type {{ product: Product, settings: import('../contact').Settings }} */
const { product, settings } = $props()
const title = $derived(`${product.name} ${product.type}`)
let photoIndex = $state(0)
let filterMode = $state('all')
/** @type {Product['variants'][number] | null} */
let selectedVariant = $state(null)
let animatePreview = $state(false)
/** @type {Set<string>} */
const preloadedPhotos = new Set()
// Half-filled charts stay off the web until every cell has a value.
const sizeChart = $derived(product.sizeChart?.rows.length && product.sizeChart.rows.every((row) => row.every((cell) => cell.trim())) ? product.sizeChart : null)
const availableSizes = $derived(typeof deriveVariantSizes === 'function' ? deriveVariantSizes(product.variants ?? [], product.sizes ?? []) : [])
const visibleVariants = $derived(/** @type {Product['variants']} */ (typeof filterAndSortVariants === 'function' ? filterAndSortVariants(product.variants ?? [], filterMode) : (product.variants ?? [])))

/** @param {Product['variants'][number]} variant */
function preloadPhoto(variant) {
  if (!variant.photo || preloadedPhotos.has(variant.photo)) return
  preloadedPhotos.add(variant.photo)
  const image = new Image()
  image.src = variant.photo
  image.decode().catch(() => {})
}

/** @param {number} direction */
function movePhoto(direction) {
  const count = product.photos.length
  photoIndex = (photoIndex + direction + count) % count
}
</script>

<article class="product shell">
  <a href="/#catalog" data-sveltekit-keepfocus class="product__back">‹ Catalog</a>
  <div class="product__overview">
    <div class="product__gallery" role="group" aria-label={`Foto ${title}`}>
      {#if product.photos.length > 1}
        <button type="button" aria-label="Foto sebelumnya" onclick={() => movePhoto(-1)}>‹</button>
      {/if}
      <span class="product__photo">
        <ProductPhoto src={product.photos[photoIndex]} alt={`${title}, foto ${photoIndex + 1}`} {...product.dimensions[photoIndex]} eager />
      </span>
      {#if product.photos.length > 1}
        <button type="button" aria-label="Foto berikutnya" onclick={() => movePhoto(1)}>›</button>
        <span class="visually-hidden" aria-live="polite">Foto {photoIndex + 1} dari {product.photos.length}</span>
      {/if}
    </div>
    <div class="product__copy">
      <h1 id="product-heading" tabindex="-1">{title}</h1>
      {#if product.priceText}<p class="product__price"><Price now={product.priceText} old={product.priceOldText} /></p>{/if}
      {#if product.bullets.length}
        <ul lang="en">
          {#each product.bullets as bullet}
            <li>{bullet}</li>
          {/each}
        </ul>
      {:else}
        <p>{product.descId}</p>
      {/if}
    </div>
  </div>

  {#if sizeChart}
    <details class="product__section" open>
      <summary><span aria-hidden="true">›</span> Size Chart</summary>
      <div class="product__table">
        <table style={`--cols: ${sizeChart.columns.length}`}>
          <caption class="visually-hidden">Size Chart {title}</caption>
          <thead>
            <tr>
              {#each sizeChart.columns as column, index (index)}
                <th scope="col">{column}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each sizeChart.rows as row, index (index)}
              <tr><th scope="row">{row[0]}</th>{#each row.slice(1) as cell, at (at)}<td>{cell}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    </details>
  {/if}

  <details class="product__section" open>
    <summary><span aria-hidden="true">›</span> Available Pieces</summary>
    {#if product.variants.length}
      <div class="product__variants-bar">
        <div class="product__filters" role="group" aria-label="Urutkan dan saring varian">
          <button
            type="button"
            class="product__filter"
            aria-pressed={filterMode === 'all'}
            onclick={() => filterMode = 'all'}
          >All</button>
          <button
            type="button"
            class="product__filter"
            aria-pressed={filterMode === 'az'}
            onclick={() => filterMode = 'az'}
          >A–Z</button>
          {#each availableSizes as size (size)}
            <button
              type="button"
              class="product__filter"
              aria-pressed={filterMode === `size:${size}`}
              aria-label={`Size ${size}`}
              onclick={() => filterMode = `size:${size}`}
            >{size}</button>
          {/each}
        </div>
      </div>
      {#if visibleVariants.length}
        <ul class="product__variants">
          {#each visibleVariants as variant (variant.id)}
            <li>
              <button type="button" class="product__variant" aria-haspopup="dialog"
                onpointerenter={() => { if (matchMedia('(pointer: fine)').matches) preloadPhoto(variant) }}
                onpointerdown={() => preloadPhoto(variant)}
                onfocus={() => preloadPhoto(variant)}
                onclick={(event) => {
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
          <p>Belum ada varian untuk ukuran ini.</p>
          <button type="button" class="product__contact" onclick={() => filterMode = 'all'}>Tampilkan semua varian</button>
        </div>
      {/if}
    {:else}
      <div class="product__empty">
        <p>Varian segera hadir.</p>
        <a class="product__contact" href={whatsappLink(settings.whatsapp, `hai kak! aku mau tanya soal ${title}`)} target="_blank" rel="noopener noreferrer">Tanya MinKala</a>
      </div>
    {/if}
  </details>
  {#if selectedVariant}
    <VariantPreview {product} {settings} variant={selectedVariant} thumbnail={selectedVariant.thumbnail} animateOpen={animatePreview} onClose={() => selectedVariant = null} />
  {/if}
</article>

<style>
.product__status { font-size: 14px; color: #8a532e; }
.product { padding-block: 24px clamp(64px, 10vw, 128px); }
.product__back { display: inline-flex; min-height: 44px; align-items: center; margin-bottom: clamp(24px, 5vw, 64px); font-size: 22px; }
.product__overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.product__gallery { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; }
.product__photo { grid-column: 2; grid-row: 1; }
.product__photo > :global(:is(img, .photo-pending)), .product__variant > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.product__gallery > button { grid-row: 1; width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; }
.product__gallery > button:first-child { grid-column: 1; }
.product__gallery > button:nth-of-type(2) { grid-column: 3; }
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
.product__variants-bar { display: flex; justify-content: flex-end; margin-top: 16px; }
.product__filters { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
.product__filter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: 6px 14px;
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--ink);
  font-size: 16px;
  line-height: 1.2;
  white-space: nowrap;
  transition: background-color 160ms var(--ease-out), border-color 160ms var(--ease-out), color 160ms var(--ease-out), transform 160ms var(--ease-out);
}
.product__filter[aria-pressed='true'] {
  background: var(--ink);
  border-color: var(--ink);
  color: var(--bg);
}
.product__filter:focus-visible { outline-offset: 3px; }
.product__variants { list-style: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px; padding: 0; margin: 24px 0 0; }
.product__variant { display: block; width: 100%; padding: 0; font-size: 20px; line-height: 1.3; text-align: center; text-wrap: balance; }
.product__variant > :global(:is(img, .photo-pending)) { margin-bottom: 12px; }
.product__empty { margin-top: 20px; }
.product__contact { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 8px 20px; border: 1px solid var(--ink); }
.product__table { overflow-x: auto; margin-top: 24px; }
/* equal columns; scrolls sideways on phones once they get narrower than 96px */
table { width: 100%; min-width: calc(var(--cols) * 96px); table-layout: fixed; border-collapse: collapse; text-align: center; }
th, td { padding: 16px; border: 1px solid var(--line); font-weight: 400; overflow-wrap: anywhere; }
th { background: var(--bg-soft); }
a, button, summary { transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover, summary:hover { opacity: 0.9; } }
@media (max-width: 700px) {
  .product__overview { grid-template-columns: 1fr; }
  .product__gallery { max-width: 480px; width: 100%; margin: 0 auto; }
  .product__variants-bar { justify-content: flex-start; }
  .product__filters { justify-content: flex-start; }
  .product__variants { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 14px; }
  .product__variant { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { a, button, summary, summary > span { transition: none; } }
</style>

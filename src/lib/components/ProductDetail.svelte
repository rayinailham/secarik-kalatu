<script>
import { whatsappLink } from '../contact'
import { splitNotes } from '../description'
import { swipeStep } from '../swipe'
import { deriveVariantSizes, filterAndSortVariants } from '../variant-filter'
import GalleryPreview from './GalleryPreview.svelte'
import Price from './Price.svelte'
import ProductPhoto from './ProductPhoto.svelte'
import VariantPreview from './VariantPreview.svelte'

/** @typedef {Awaited<ReturnType<typeof import('../server/public-data').loadProducts>>[number]} Product */
/** @type {{ product: Product, settings: import('../contact').Settings }} */
const { product, settings } = $props()
const title = $derived(`${product.name} ${product.type}`)
let photoIndex = $state(0)
let descOpen = $state(false)
let descClamped = $state(false)
/** @type {HTMLParagraphElement | undefined} */
let descEl = $state()
let nameFilter = $state('')
let sizeFilter = $state('')
let sortOrder = $state('default')
let galleryOpen = $state(false)
/** @type {{ x: number, y: number } | null} */
let touchStart = null
let swiped = false
let animateGallery = $state(false)
/** @type {Product['variants'][number] | null} */
let selectedVariant = $state(null)
let animatePreview = $state(false)
/** @type {Set<string>} */
const preloadedPhotos = new Set()
const photos = $derived(product.photos ?? [])
const dimensions = $derived(product.dimensions ?? [])
const activePhoto = $derived(photos[photoIndex] || null)
const variants = $derived(product.variants ?? [])
const description = $derived(splitNotes(product.descId))
// Half-filled charts stay off the web until every cell has a value.
const sizeChart = $derived(product.sizeChart?.rows.length && product.sizeChart.rows.every((row) => row.every((cell) => cell.trim())) ? product.sizeChart : null)
const availableSizes = $derived(deriveVariantSizes(variants, product.sizes ?? []))
const visibleVariants = $derived(/** @type {Product['variants']} */ (filterAndSortVariants(variants, { name: nameFilter, size: sizeFilter, sort: sortOrder })))

$effect(() => {
  const el = descEl
  if (!el || descOpen) return
  const observer = new ResizeObserver(() => { descClamped = el.scrollHeight > el.clientHeight + 1 })
  observer.observe(el)
  return () => observer.disconnect()
})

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
  const count = photos.length
  if (!count) return
  photoIndex = (photoIndex + direction + count) % count
}
</script>

<article class="product shell">
  <a href="/#catalog" data-sveltekit-keepfocus class="product__back">‹ Catalog</a>
  <div class="product__overview">
    <div class="product__gallery" role="group" aria-label={`Foto ${title}`}>
      {#if photos.length > 1}
        <button type="button" class="product__arrow product__arrow--prev" aria-label="Foto sebelumnya" onclick={() => movePhoto(-1)}>‹</button>
      {/if}
      <div class="product__photo">
        {#if activePhoto}
          <button
            type="button"
            class="product__photo-btn"
            aria-haspopup="dialog"
            aria-label={`Perbesar foto ${title}, foto ${photoIndex + 1}`}
            ontouchstart={(event) => { swiped = false; touchStart = { x: event.touches[0].clientX, y: event.touches[0].clientY } }}
            ontouchend={(event) => {
              const touch = event.changedTouches[0]
              const step = touchStart && photos.length > 1 ? swipeStep(touch.clientX - touchStart.x, touch.clientY - touchStart.y) : 0
              touchStart = null
              if (step) { swiped = true; movePhoto(step) }
            }}
            onclick={(event) => {
              // the click that ends a swipe changes the photo instead of opening the preview
              if (swiped) { swiped = false; return }
              event.currentTarget.focus({ preventScroll: true })
              animateGallery = event.detail > 0
              galleryOpen = true
            }}
          >
            <ProductPhoto src={activePhoto} alt={`${title}, foto ${photoIndex + 1}`} {...(dimensions[photoIndex] ?? {})} eager />
            <span class="product__zoom-hint" aria-hidden="true">
              <svg viewBox="0 0 20 20" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="8.5" cy="8.5" r="5.5" />
                <path d="m12.8 12.8 4.2 4.2" />
                <path d="M8.5 6.2v4.6M6.2 8.5h4.6" />
              </svg>
            </span>
          </button>
          {#if photos.length > 1}<span class="product__photo-count" aria-hidden="true">{photoIndex + 1}/{photos.length}</span>{/if}
        {:else}
          <ProductPhoto src={null} alt={`${title}, foto ${photoIndex + 1}`} eager />
        {/if}
      </div>
      {#if photos.length > 1}
        <button type="button" class="product__arrow product__arrow--next" aria-label="Foto berikutnya" onclick={() => movePhoto(1)}>›</button>
        <span class="visually-hidden" aria-live="polite">Foto {photoIndex + 1} dari {photos.length}</span>
        <div class="product__thumbs">
          {#each photos as photo, index (index)}
            <button type="button" class="product__thumb" aria-label={`Lihat foto ${index + 1}`} aria-current={index === photoIndex} onclick={() => (photoIndex = index)}>
              <img src={photo} alt="" width="64" height="85" loading="lazy" decoding="async" />
            </button>
          {/each}
        </div>
      {/if}
    </div>
    <div class="product__copy">
      <h1 id="product-heading" tabindex="-1">{title}</h1>
      {#if product.priceText}<p class="product__price"><Price now={product.priceText} old={product.priceOldText} /></p>{/if}
      {#if variants.length}
        <!-- Phones: a marketplace-style variant strip above the fold, so shoppers see the pieces exist before scrolling. -->
        <a class="product__pieces-link" href="#available-pieces-heading">
          <span class="product__pieces-thumbs" aria-hidden="true">
            {#each variants.slice(0, 5) as variant (variant.id)}<img src={variant.thumbnail} alt="" width="44" height="58" loading="lazy" decoding="async" />{/each}
          </span>
          <span>{variants.length} {variants.length === 1 ? 'piece' : 'pieces'} ›</span>
        </a>
      {/if}
      {#if product.bullets.length}
        <h2 class="product__spec-heading">Specification</h2>
        <ul lang="en">
          {#each product.bullets as bullet}
            <li>{bullet}</li>
          {/each}
        </ul>
      {:else}
        <p lang="id">{description.body}</p>
      {/if}
    </div>
  </div>

  <!-- Without bullets the description already fills the copy column above. -->
  {#if (product.bullets.length && description.body) || description.notes.length}
    <section class="product__about" aria-label="Deskripsi produk">
      {#if product.bullets.length && description.body}<div>
        <h2 id="description-heading" class="product__section-heading">Deskripsi Produk</h2>
        <p bind:this={descEl} id="product-description" lang="id" class="product__desc" class:is-clamped={!descOpen} class:has-more={descClamped && !descOpen}>{description.body}</p>
        {#if descClamped || descOpen}
          <button type="button" class="product__more" aria-expanded={descOpen} aria-controls="product-description" onclick={() => (descOpen = !descOpen)}>{descOpen ? 'Tutup' : 'Baca selengkapnya'}</button>
        {/if}
      </div>{/if}
      {#if description.notes.length}
        <div class="product__notes">
          <h3>Catatan</h3>
          <ol lang="id">{#each description.notes as note}<li>{note}</li>{/each}</ol>
        </div>
      {/if}
    </section>
  {/if}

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

  <section class="product__section" aria-labelledby="available-pieces-heading">
    <h2 id="available-pieces-heading" class="product__section-heading">Available Pieces</h2>
    {#if variants.length}
      <div class="product__variants-bar">
        <p class="product__count" aria-live="polite">
          {#if visibleVariants.length === variants.length}
            {variants.length} {variants.length === 1 ? 'piece' : 'pieces'}
          {:else}
            {visibleVariants.length} of {variants.length} pieces
          {/if}
        </p>
        <div class="product__filters">
          <label class="product__name-filter">
            <span class="product__filter-label">Name</span>
            <input type="search" placeholder="Search pieces" bind:value={nameFilter} />
          </label>
          {#if availableSizes.length}
            <div class="product__filter-group" role="group" aria-labelledby="size-filter-label">
              <span id="size-filter-label" class="product__filter-label">Size</span>
              <button type="button" class="product__filter" aria-pressed={!sizeFilter} onclick={() => sizeFilter = ''}>All</button>
              {#each availableSizes as size (size)}
                <button
                  type="button"
                  class="product__filter"
                  aria-pressed={sizeFilter === size}
                  aria-label={`Size ${size}`}
                  onclick={() => sizeFilter = size}
                >{size}</button>
              {/each}
            </div>
          {/if}
          <label class="product__sort">
            <span class="product__filter-label">Sort by</span>
            <select bind:value={sortOrder}>
              <option value="default">Default</option>
              <option value="az">Name A–Z</option>
            </select>
          </label>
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
          <p>No pieces match your filters.</p>
          <button type="button" class="product__contact" onclick={() => { nameFilter = ''; sizeFilter = '' }}>Clear filters</button>
        </div>
      {/if}
    {:else}
      <div class="product__empty">
        <p>Varian segera hadir.</p>
        <a class="product__contact" href={whatsappLink(settings.whatsapp, `hai kak! aku mau tanya soal ${title}`)} target="_blank" rel="noopener noreferrer">Tanya MinKala</a>
      </div>
    {/if}
  </section>

  <!-- Phones: marketplace-style bottom bar, so asking or picking a piece is one thumb away at any scroll depth. -->
  <div class="product__buybar">
    <a class="product__buybar-ask" href={whatsappLink(settings.whatsapp, `hai kak! aku mau tanya soal ${title}`)} target="_blank" rel="noopener noreferrer">
      <svg viewBox="0 0 32 32" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2">
        <path d="M27.5 15.5a12 12 0 0 1-17.9 10.4L3 28l2-6.4a12 12 0 1 1 22.5-6.1Z" />
        <path d="M11 9c-4 4 7 15 11 10l-4-3-2 2-3-3 2-2-3-4Z" stroke-linejoin="round" />
      </svg>
      Tanya MinKala
    </a>
    {#if variants.length}<a class="product__buybar-pick" href="#available-pieces-heading">Pilih Piece</a>{/if}
  </div>

  {#if galleryOpen && activePhoto}
    <GalleryPreview
      {title}
      {photos}
      {dimensions}
      initialIndex={photoIndex}
      animateOpen={animateGallery}
      onIndexChange={(index) => photoIndex = index}
      onClose={() => galleryOpen = false}
    />
  {/if}

  {#if selectedVariant}
    <VariantPreview {product} {settings} variant={selectedVariant} thumbnail={selectedVariant.thumbnail} animateOpen={animatePreview} onClose={() => selectedVariant = null} />
  {/if}
</article>

<style>
.product__status { font-size: 14px; color: #8a532e; }
.product { padding-block: 24px clamp(64px, 10vw, 128px); }
.product__back { display: inline-flex; min-height: 44px; align-items: center; margin-bottom: clamp(16px, 2.5vw, 32px); font-size: 22px; }
.product__overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.product__gallery { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; }
.product__photo { grid-column: 2; grid-row: 1; position: relative; }
.product__photo-btn { display: block; position: relative; width: 100%; padding: 0; border: 0; background: none; }
.product__photo-btn:active { transform: scale(0.985); }
.product__photo-btn > :global(:is(img, .photo-pending)),
.product__photo > :global(:is(img, .photo-pending)),
.product__variant > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.product__zoom-hint {
  position: absolute;
  right: 10px;
  bottom: 10px;
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  border-radius: 50%;
  background: color-mix(in srgb, var(--bg) 84%, transparent);
  border: 1px solid var(--line);
  color: var(--ink);
  opacity: 0.78;
  pointer-events: none;
  transition: opacity 160ms var(--ease-out);
}
.product__photo-count, .product__buybar, .product__pieces-link { display: none; }
#available-pieces-heading { scroll-margin-top: calc(var(--site-nav-height) + 16px); }
.product__arrow { grid-row: 1; width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; }
.product__arrow--prev { grid-column: 1; }
.product__arrow--next { grid-column: 3; }
h1 { margin: 0 0 24px; }
.product__copy { font-size: clamp(19px, 2.1vw, 25px); }
.product__copy ul { margin: 0; padding-left: 1.15em; }
.product__copy li + li { margin-top: 12px; }
.product__copy p { margin: 0; }
.product__copy .product__price { margin: -14px 0 16px; }
.product__section { margin-top: clamp(40px, 5vw, 64px); padding-top: clamp(24px, 2.5vw, 32px); border-top: 1px solid var(--line); }
.product__spec-heading { margin: 0 0 8px; font-family: "Fraunces", var(--serif); font-weight: 400; font-size: 0.95em; }
.product__thumbs { grid-column: 2; display: flex; gap: 8px; margin-top: 12px; overflow-x: auto; scrollbar-width: none; }
.product__thumb { flex: 0 0 56px; padding: 0; border: 1px solid transparent; background: none; opacity: 0.6; }
.product__thumb[aria-current="true"] { border-color: var(--ink); opacity: 1; }
.product__thumb img { display: block; width: 100%; aspect-ratio: 3 / 4; object-fit: cover; }
.product__about {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr);
  gap: clamp(32px, 5vw, 72px);
  margin-top: clamp(32px, 3vw, 40px);
  padding-top: clamp(24px, 2.5vw, 32px);
  border-top: 1px solid var(--line);
}
.product__desc { margin: 12px 0 0; font-size: clamp(18px, 1.8vw, 21px); }
.product__desc.is-clamped {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.product__desc.has-more { mask-image: linear-gradient(#000 55%, transparent); }
.product__more { min-height: 44px; padding: 0; border: 0; background: none; color: var(--ink); font: inherit; font-size: 16px; text-decoration: underline; text-underline-offset: 3px; }
.product__notes { padding-top: 10px; font-size: 16px; color: var(--ink-soft); }
.product__notes h3 { margin: 0 0 8px; font-family: "Fraunces", var(--serif); font-weight: 400; font-size: 20px; color: var(--ink); }
.product__notes ol { margin: 0; padding-left: 1.2em; }
.product__notes li + li { margin-top: 6px; }
.product__section-heading {
  margin: 0;
  min-height: 44px;
  display: flex;
  align-items: center;
  font-family: "Fraunces", var(--serif);
  font-weight: 400;
  font-size: clamp(24px, 2.6vw, 30px);
  letter-spacing: -0.012em;
  line-height: 1.1;
  text-wrap: balance;
}
summary { display: flex; gap: 12px; align-items: center; min-height: 44px; list-style: none; cursor: pointer; }
summary::-webkit-details-marker { display: none; }
summary > span { display: inline-block; transition: transform 180ms var(--ease-out); }
details[open] > summary > span { transform: rotate(90deg); }
.product__variants-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 20px;
  margin-top: 16px;
}
.product__count {
  margin: 0;
  color: var(--ink-soft);
  font-size: 15px;
  line-height: 1.3;
}
.product__filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 10px 16px;
}
.product__filter-group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}
.product__name-filter { display: flex; align-items: center; gap: 8px; flex: 1 1 200px; min-width: 0; }
.product__name-filter input,
.product__sort select {
  font: inherit;
  font-size: 16px;
  color: var(--ink);
  background: var(--bg);
  border: 1px solid var(--line);
  border-radius: 0;
  padding: 8px 12px;
  min-height: 44px;
}
.product__name-filter input { width: 100%; min-width: 0; }
.product__name-filter input::placeholder { color: var(--ink-soft); }
.product__sort { display: flex; align-items: center; gap: 8px; }
.product__filter-label {
  color: var(--ink-soft);
  font-size: 14px;
  letter-spacing: 0.04em;
  line-height: 1;
}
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
@media (hover: hover) and (pointer: fine) {
  a:hover, button:hover, summary:hover { opacity: 0.9; }
  .product__photo-btn:hover .product__zoom-hint,
  .product__photo-btn:focus-visible .product__zoom-hint { opacity: 1; }
}
/* Desktop: cap the photo by viewport height so "Deskripsi Produk" peeks above the fold. */
@media (min-width: 701px) {
  .product__gallery { width: min(100%, calc(52svh * 3 / 4 + 88px)); justify-self: center; }
}
@media (max-width: 700px) {
  .product__overview { grid-template-columns: 1fr; }
  /* Phones: edge-to-edge photo, swipe instead of arrows, "1/2" counter like marketplace apps. */
  .product__gallery { grid-template-columns: minmax(0, 1fr); width: 100%; }
  .product__arrow { display: none; }
  .product__photo { grid-column: 1; }
  /* the "1/2" counter and swipe replace photo thumbs, leaving one strip (the pieces) under the photo */
  .product__thumbs { display: none; }
  .product__photo { margin-inline: calc(var(--gutter) * -1); touch-action: pan-y; }
  .product__photo-count { display: block; position: absolute; left: 12px; bottom: 12px; padding: 2px 10px; border-radius: 999px; background: color-mix(in srgb, var(--ink) 72%, transparent); color: var(--bg); font-size: 14px; line-height: 1.6; pointer-events: none; }
  /* columns size to their text so "15 x 22 cm (A5)" stays on one line */
  table { table-layout: auto; min-width: 0; }
  .product__buybar { display: flex; gap: 10px; position: fixed; inset: auto 0 0; z-index: 20; padding: 10px var(--gutter) calc(10px + env(safe-area-inset-bottom, 0px)); background: var(--bg); border-top: 1px solid var(--line); }
  .product__buybar a { flex: 1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; border: 1px solid var(--ink); font-size: 16px; }
  /* Phone type scale, measured against Tokopedia's mobile product page (body 14px, price 20px): our serif runs wide, so 16px body. */
  .product { padding-top: 4px; }
  .product__back { min-height: 40px; margin-bottom: 4px; font-size: 18px; }
  .product__copy { display: flex; flex-direction: column; font-size: 16px; }
  .product__copy h1 { order: -2; margin: 0 0 4px; font-size: 24px; line-height: 1.2; }
  /* price, name, then the pieces strip: Tokopedia's order, and price + name stay above the bar on a 390x844 phone */
  .product__copy .product__price { order: -2; margin: 0 0 8px; font-size: 22px; }
  .product__pieces-link { order: -1; display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 44px; margin: 0 0 20px; font-size: 15px; }
  .product__pieces-thumbs { display: flex; gap: 6px; }
  .product__pieces-thumbs img { width: 44px; height: 58px; object-fit: cover; background: var(--bg-soft); }
  .product__desc { font-size: 16px; }
  .product__section-heading { font-size: 21px; }
  .product__variant { font-size: 16px; }
  .product__buybar-pick, .product__buybar-ask:only-child { background: var(--ink); color: var(--bg); }
  .product__buybar a:active { transform: scale(0.97); }
  /* keep the footer's last line clear of the bar */
  :global(body:has(.product__buybar)) { padding-bottom: calc(69px + env(safe-area-inset-bottom, 0px)); }
  th, td { padding: 10px 8px; font-size: 16px; white-space: nowrap; overflow-wrap: normal; }
  .product__about { grid-template-columns: 1fr; }
  .product__variants-bar { align-items: flex-start; }
  .product__filters { justify-content: flex-start; }
  .product__filters { width: 100%; }
  .product__name-filter { flex-basis: 100%; }
  .product__variants { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 16px; }
}
@media (prefers-reduced-motion: reduce) {
  a, button, summary, summary > span, .product__zoom-hint, .product__filter { transition: none; }
  .product__photo-btn:active { transform: none; }
}
</style>

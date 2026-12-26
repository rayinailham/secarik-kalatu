<script>
import Price from './Price.svelte'
import ProductPhoto from './ProductPhoto.svelte'
/** @type {{ title: string, intro: string, products: Awaited<ReturnType<typeof import('../server/public-data').loadProducts>> }} */
const { products, title, intro } = $props()
import { useScrollMotion } from '../motion/useScrollMotion'

/** @type {HTMLHeadingElement} */
let heading
/** @type {HTMLUListElement} */
let grid

useScrollMotion((reveal) => {
  reveal([heading], { start: 88, y: 0, duration: 0.48 })
  reveal(grid.children, { start: 86, x: 0, y: 0, duration: 0.5, batch: 3, stagger: 0.07 })
})
</script>

<section id="catalog" class="catalog shell" aria-labelledby="catalog-heading">
  <h2 id="catalog-heading" bind:this={heading} tabindex="-1">{title}</h2>
  {#if intro}<p class="catalog__intro">{intro}</p>{/if}
  <ul bind:this={grid} class="catalog__grid">
    {#each products as product (product.slug)}
      <li>
        <a data-product-card="catalog" href={`/p/${product.slug}`}>
          <ProductPhoto src={product.thumbnails[0]} alt="" />
          <span class="catalog__caption">{product.name} {product.type}</span>
          {#if product.priceText}<span class="card-price"><Price now={product.priceText} old={product.priceOldText} /></span>{/if}
        </a>
      </li>
    {/each}
  </ul>
  {#if !products.length}<p>Produk segera hadir.</p>{/if}
</section>

<style>
.catalog { padding-block: clamp(56px, 8vw, 112px); scroll-margin-top: calc(var(--nav-height, 0px) + 20px); }
h2 { margin: 0 0 clamp(32px, 5vw, 56px); text-align: center; }
h2:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; }
.catalog__grid {
  --catalog-col-gap: clamp(12px, 3vw, 40px);
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: clamp(28px, 4.5vw, 56px) var(--catalog-col-gap);
  max-width: 960px;
  list-style: none;
  margin: 0 auto;
  padding: 0;
}
li:last-child:nth-child(3n + 1) { grid-column: 2; }
a { display: block; text-align: center; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
a > :global(:is(img, .photo-pending)) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.catalog__caption {
  display: block;
  margin-top: clamp(10px, 1.5vw, 18px);
  font-size: clamp(14px, 2vw, 22px);
  line-height: 1.3;
  text-wrap: balance;
  overflow-wrap: break-word;
}
.catalog__intro { max-width: 54ch; text-align: center; margin: -16px auto 36px; }
.card-price { display: block; margin-top: 4px; font-size: clamp(13px, 1.4vw, 16px); line-height: 1.35; }
/* Phones: two columns like marketplace apps, so photos and names stay readable. */
@media (max-width: 600px) {
  .catalog__grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .catalog__caption { font-size: 17px; }
  .card-price { font-size: 15px; }
  li:last-child:nth-child(3n + 1) { grid-column: auto; }
  li:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    width: calc((100% - var(--catalog-col-gap)) / 2);
    justify-self: center;
  }
}
@media (hover: hover) and (pointer: fine) { a:hover { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { a { transition: none; } }
</style>

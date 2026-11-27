<script setup>
import ProductPhoto from './ProductPhoto.vue'
import { ref } from 'vue'
import { PRODUCTS } from '../data/products'
import { useScrollMotion } from '../composables/useScrollMotion'

const heading = ref(null)
const grid = ref(null)

useScrollMotion((reveal) => {
  reveal([heading.value], { y: 18 })
  reveal(grid.value.children, { start: 90, batch: 2, stagger: 0.08 })
})
</script>

<template>
  <section id="catalog" class="catalog shell" aria-labelledby="catalog-heading">
    <h2 id="catalog-heading" ref="heading" tabindex="-1">Catalog</h2>
    <ul ref="grid" class="catalog__grid">
      <li v-for="product in PRODUCTS" :key="product.slug">
        <a :href="`#/p/${product.slug}`">
          <ProductPhoto :src="product.photos[0]" :alt="`${product.name} ${product.type}`" />
          <span class="catalog__caption">{{ product.name }} {{ product.type }}</span>
        </a>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.catalog { padding-block: clamp(64px, 9vw, 128px); scroll-margin-top: 32px; }
h2 { margin: 0 0 clamp(40px, 6vw, 72px); text-align: center; font-size: clamp(36px, 5vw, 56px); line-height: 1.15; font-weight: 400; }
.catalog__grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(40px, 7vw, 96px) clamp(20px, 8vw, 112px); max-width: 900px; list-style: none; margin: 0 auto; padding: 0; }
li:last-child:nth-child(odd) { grid-column: 1 / -1; width: calc((100% - clamp(20px, 8vw, 112px)) / 2); justify-self: center; }
a { display: block; container-type: inline-size; text-align: center; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
:is(img, .photo-pending) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
/* one line, same size for every item: capped so the longest paired name ("Tulo Groceries Bag", 7.98em) fits its card */
.catalog__caption { display: block; margin-top: clamp(14px, 2vw, 24px); font-size: min(clamp(19px, 2.8vw, 32px), 12cqi); line-height: 1.3; white-space: nowrap; }
/* the odd last item sits alone on its row, so its longer name may run past the photo, centred */
li:last-child:nth-child(odd) .catalog__caption { width: max-content; margin-inline: 50%; translate: -50% 0; }
a:focus-visible { outline: 2px solid var(--ink); outline-offset: 5px; }
a:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) { a:hover { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { a { transition: none; } a:active { transform: none; } }
</style>

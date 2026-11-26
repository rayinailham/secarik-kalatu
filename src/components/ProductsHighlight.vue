<script setup>
import ProductPhoto from './ProductPhoto.vue'
import { ref } from 'vue'
import { PRODUCTS } from '../data/products'

const track = ref(null)

function move(direction) {
  const el = track.value
  const step = el.children[0].getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap)
  const end = el.scrollWidth - el.clientWidth
  const wrap = direction > 0 ? el.scrollLeft >= end - 2 : el.scrollLeft <= 2
  const left = wrap ? (direction > 0 ? 0 : end) : el.scrollLeft + direction * step
  el.scrollTo({ left, behavior: 'instant' })
}
</script>

<template>
  <section class="highlights shell" aria-labelledby="products-heading">
    <h2 id="products-heading">Products</h2>
    <div class="highlights__carousel">
      <button type="button" class="highlights__arrow" aria-label="Produk sebelumnya" @click="move(-1)">‹</button>
      <ul ref="track" class="highlights__track" aria-label="Pilihan produk">
        <li v-for="product in PRODUCTS" :key="product.slug">
          <a class="highlights__card" :href="`#/p/${product.slug}`">
            <ProductPhoto :src="product.photos[0]" :alt="`${product.name} ${product.type}`" />
            <span class="highlights__caption">{{ product.name }} {{ product.type }}</span>
          </a>
        </li>
      </ul>
      <button type="button" class="highlights__arrow" aria-label="Produk berikutnya" @click="move(1)">›</button>
    </div>
  </section>
</template>

<style scoped>
.highlights { padding-block: clamp(80px, 10vw, 144px) 40px; }
h2 { margin: 0 0 clamp(32px, 5vw, 64px); text-align: center; font-size: clamp(36px, 5vw, 56px); font-weight: 400; line-height: 1.15; }
.highlights__carousel { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; gap: clamp(4px, 2vw, 28px); }
.highlights__track { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 48px) / 3); column-gap: 24px; list-style: none; margin: 0; padding: 6px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 6px; scrollbar-width: none; }
.highlights__track::-webkit-scrollbar { display: none; }
.highlights__track li { min-width: 0; scroll-snap-align: start; }
.highlights__card { display: block; container-type: inline-size; text-align: center; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
:is(img, .photo-pending) { width: 100%; height: auto; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
/* one line, same size for every card: 7cqi fits the longest name ("Emmy Embroidered Mirror Charm", 13.86em) */
.highlights__caption { display: block; margin-top: 20px; font-size: min(clamp(20px, 2.4vw, 28px), 7cqi); line-height: 1.3; white-space: nowrap; }
.highlights__arrow { width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
a:active, button:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover { opacity: 0.9; } }
@media (max-width: 600px) {
  .highlights { padding-inline: 8px; }
  .highlights__track { grid-auto-columns: 76%; column-gap: 16px; }
}
@media (prefers-reduced-motion: reduce) { a, button { transition: none; } a:active, button:active { transform: none; } }
</style>

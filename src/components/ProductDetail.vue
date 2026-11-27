<script setup>
import ProductPhoto from './ProductPhoto.vue'
import { computed, onMounted, ref } from 'vue'
import gsap from 'gsap'
import { getProduct } from '../data/products'
import { waLink } from '../data/contact'
import { useScrollMotion } from '../composables/useScrollMotion'
import VariantPreview from './VariantPreview.vue'

const props = defineProps({
  slug: { type: String, required: true },
  animateGallery: Boolean,
})
const product = computed(() => getProduct(props.slug))
const title = computed(() => `${product.value.name} ${product.value.type}`)
const photoIndex = ref(0)
const selectedVariant = ref(null)
const heading = ref(null)
const galleryPhoto = ref(null)
const variants = ref(null)
const hasSizeChart = computed(() => {
  const chart = product.value.sizeChart
  return chart?.rows.length > 0 && chart.rows.every((row) =>
    [row.size, row.product, row.bookFit].every((value) => value != null && String(value).trim() !== ''),
  )
})

function movePhoto(direction) {
  const count = product.value.photos.length
  photoIndex.value = (photoIndex.value + direction + count) % count
}

onMounted(() => {
  heading.value?.focus({ preventScroll: true })
})

useScrollMotion((reveal, atMount) => {
  if (props.animateGallery && atMount) {
    gsap.fromTo(galleryPhoto.value, { autoAlpha: 0, y: 16 }, {
      autoAlpha: 1, y: 0, duration: 0.9, ease: 'power2.out', clearProps: 'transform,opacity,visibility',
    })
  }
  if (variants.value) reveal(variants.value.children, { start: 90, batch: 2, stagger: 0.08 })
})
</script>

<template>
  <article class="product shell">
    <a href="#catalog" class="product__back">‹ Catalog</a>
    <div class="product__overview">
      <div class="product__gallery" role="group" :aria-label="`Foto ${title}`">
        <button v-if="product.photos.length > 1" type="button" aria-label="Foto sebelumnya" @click="movePhoto(-1)">‹</button>
        <span ref="galleryPhoto" class="product__photo">
          <ProductPhoto :src="product.photos[photoIndex]" :alt="`${title}, foto ${photoIndex + 1}`" eager />
        </span>
        <button v-if="product.photos.length > 1" type="button" aria-label="Foto berikutnya" @click="movePhoto(1)">›</button>
        <span v-if="product.photos.length > 1" class="visually-hidden" aria-live="polite">Foto {{ photoIndex + 1 }} dari {{ product.photos.length }}</span>
      </div>
      <div class="product__copy">
        <h1 ref="heading" tabindex="-1">{{ title }}</h1>
        <ul v-if="product.bullets.length" lang="en">
          <li v-for="bullet in product.bullets" :key="bullet">{{ bullet }}</li>
        </ul>
        <p v-else>{{ product.descId }}</p>
      </div>
    </div>

    <details v-if="hasSizeChart" class="product__section" open>
      <summary><span aria-hidden="true">›</span> Size Chart</summary>
      <div class="product__table">
        <table>
          <caption class="visually-hidden">Size Chart {{ title }}</caption>
          <thead><tr><th scope="col">Size</th><th v-for="column in product.sizeChart.columns" :key="column" scope="col">{{ column }}</th></tr></thead>
          <tbody><tr v-for="row in product.sizeChart.rows" :key="row.size"><th scope="row">{{ row.size }}</th><td>{{ row.product }}</td><td>{{ row.bookFit }}</td></tr></tbody>
        </table>
      </div>
    </details>

    <details class="product__section" open>
      <summary><span aria-hidden="true">›</span> Available Pieces</summary>
      <ul v-if="product.variants.length" ref="variants" class="product__variants">
        <li v-for="variant in product.variants" :key="variant.name">
          <button type="button" class="product__variant" aria-haspopup="dialog" @click="selectedVariant = variant">
            <ProductPhoto :src="variant.photo" :alt="`${title}, varian ${variant.name}`" width="300" height="400" />
            <span>{{ variant.name }}<template v-if="variant.sizes.length">, size {{ variant.sizes.join(', ') }}</template></span>
          </button>
        </li>
      </ul>
      <div v-else class="product__empty">
        <p>Varian segera hadir.</p>
        <a class="product__contact" :href="waLink(`hai kak! aku mau tanya soal ${title}`)" target="_blank" rel="noopener noreferrer">Tanya MinKala</a>
      </div>
    </details>
    <VariantPreview v-if="selectedVariant" :product="product" :variant="selectedVariant" @close="selectedVariant = null" />
  </article>
</template>

<style scoped>
.product { padding-block: 24px clamp(64px, 10vw, 128px); }
.product__back { display: inline-flex; min-height: 44px; align-items: center; margin-bottom: clamp(24px, 5vw, 64px); font-size: 22px; }
.product__overview { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(32px, 5vw, 72px); align-items: start; }
.product__gallery { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; }
.product__photo { grid-column: 2; grid-row: 1; }
.product__photo > :is(img, .photo-pending), .product__variant :is(img, .photo-pending) { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
.product__gallery > button { grid-row: 1; width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; }
.product__gallery > button:first-child { grid-column: 1; }
.product__gallery > button:nth-of-type(2) { grid-column: 3; }
h1 { font-size: clamp(32px, 4vw, 48px); line-height: 1.2; font-weight: 400; margin: 0 0 24px; }
.product__copy { font-size: clamp(19px, 2.1vw, 25px); }
.product__copy ul { margin: 0; padding-left: 1.15em; }
.product__copy li + li { margin-top: 12px; }
.product__copy p { margin: 0; }
.product__section { margin-top: clamp(48px, 7vw, 88px); }
summary { display: flex; gap: 12px; align-items: center; min-height: 44px; list-style: none; cursor: pointer; font-size: clamp(25px, 3vw, 32px); }
summary::-webkit-details-marker { display: none; }
summary > span { display: inline-block; transition: transform 180ms var(--ease-out); }
details[open] > summary > span { transform: rotate(90deg); }
.product__variants { list-style: none; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 24px; padding: 0; margin: 28px 0 0; }
.product__variant { display: block; width: 100%; padding: 0; font-size: 20px; line-height: 1.3; text-align: center; }
.product__variant > :is(img, .photo-pending) { margin-bottom: 12px; }
.product__empty { margin-top: 20px; }
.product__contact { display: inline-flex; align-items: center; justify-content: center; min-height: 44px; padding: 8px 20px; border: 1px solid var(--ink); }
.product__table { overflow-x: auto; margin-top: 24px; }
table { width: 100%; border-collapse: collapse; text-align: center; }
th, td { padding: 16px; border: 1px solid var(--line); font-weight: 400; }
th { background: var(--bg-soft); }
a, button { transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
a:focus-visible, button:focus-visible, summary:focus-visible { outline: 2px solid var(--ink); outline-offset: 4px; }
h1:focus { outline: none; }
a:active, button:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover { opacity: 0.9; } }
@media (max-width: 700px) {
  .product__overview { grid-template-columns: 1fr; }
  .product__gallery { max-width: 480px; width: 100%; margin: 0 auto; }
  .product__variants { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 14px; }
  .product__variant { font-size: 18px; }
}
@media (prefers-reduced-motion: reduce) { a, button, summary > span { transition: none; } a:active, button:active { transform: none; } }
</style>

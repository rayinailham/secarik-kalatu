<script setup>
import ProductPhoto from './ProductPhoto.vue'
import { onBeforeUnmount, ref } from 'vue'
import gsap from 'gsap'
import { PRODUCTS } from '../data/products'
import { motionQuery, useScrollMotion } from '../composables/useScrollMotion'

const heading = ref(null)
const track = ref(null)
let motion
let destination
let wrapPending = false

function finishMove(el) {
  el.style.removeProperty('scroll-snap-type')
  el.style.removeProperty('opacity')
  motion = destination = undefined
  wrapPending = false
}

function move(direction) {
  const el = track.value
  const step = el.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap)
  const end = el.scrollWidth - el.clientWidth
  const from = destination ?? el.scrollLeft
  const atEnd = from >= end - 2
  const wrap = direction > 0 ? atEnd : from <= 2
  const index = atEnd ? Math.ceil((end - 2) / step) : Math.round(from / step)
  const left = wrap ? (direction > 0 ? 0 : end) : gsap.utils.clamp(0, end, (index + direction) * step)
  motion?.kill()
  if (!window.matchMedia(motionQuery).matches) {
    finishMove(el)
    el.scrollTo({ left, behavior: 'instant' })
    return
  }

  destination = left
  el.style.scrollSnapType = 'none'
  if (wrap || wrapPending) {
    wrapPending = true
    motion = gsap.timeline({ onComplete: () => finishMove(el) })
      .to(el, { opacity: 0, duration: 0.14, ease: 'power1.in' })
      .call(() => {
        el.scrollTo({ left, behavior: 'instant' })
        wrapPending = false
      })
      .to(el, { opacity: 1, duration: 0.18, ease: 'power1.out' })
  } else {
    el.style.removeProperty('opacity')
    motion = gsap.to(el, {
      scrollLeft: left, duration: 0.42,
      ease: 'power3.inOut',
      onComplete: () => finishMove(el),
    })
  }
}

function stopMove() {
  if (!motion) return
  const el = track.value
  motion.kill()
  el.scrollTo({ left: destination, behavior: 'instant' })
  finishMove(el)
}

onBeforeUnmount(stopMove)
useScrollMotion((reveal) => {
  reveal([heading.value], { y: 18 })
  const el = track.value
  const carousel = el.parentElement
  const { left, right } = el.getBoundingClientRect()
  const cards = Array.from(el.children).filter((card) => {
    const rect = card.getBoundingClientRect()
    return rect.right > left && rect.left < right
  })
  reveal(cards, {
    trigger: carousel, start: 82, x: -60, y: 0, duration: 1.6, stagger: 0.12,
    fade: carousel.querySelectorAll('.highlights__arrow'),
  })
  return stopMove
})
</script>

<template>
  <section class="highlights shell" aria-labelledby="products-heading">
    <h2 id="products-heading" ref="heading">Products</h2>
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
.highlights__arrow { width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; transition: transform 120ms var(--ease-out); }
a:focus-visible, button:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.highlights__arrow:focus-visible { opacity: 1 !important; }
a:active { transform: scale(0.97); }
.highlights__arrow:active { transform: scale(0.95); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover { opacity: 0.9; } }
@media (max-width: 600px) {
  .highlights { padding-inline: 8px; }
  .highlights__track { grid-auto-columns: 76%; column-gap: 16px; }
}
@media (prefers-reduced-motion: reduce) { a, button { transition: none; } a:active, .highlights__arrow:active { transform: none; } }
</style>

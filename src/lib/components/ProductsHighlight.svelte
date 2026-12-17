<script>
import Price from './Price.svelte'
import ProductPhoto from './ProductPhoto.svelte'
import { onMount } from 'svelte'
import { gsap } from 'gsap'
/** @type {{ title: string, intro?: string, products: Awaited<ReturnType<typeof import('../server/public-data').loadProducts>> }} */
const { products, title, intro = '' } = $props()
import { motionQuery, useScrollMotion } from '../motion/useScrollMotion'

/** @type {HTMLHeadingElement} */
let heading
/** @type {HTMLUListElement} */
let track
/** @type {gsap.core.Tween | gsap.core.Timeline | undefined} */
let motion
/** @type {number | undefined} */
let destination
let wrapPending = false
let canScroll = $state(false)

onMount(() => {
  const measure = () => canScroll = track.scrollWidth - track.clientWidth > 2
  const observer = new ResizeObserver(measure)
  observer.observe(track)
  measure()
  return () => {
    observer.disconnect()
    stopMove()
  }
})

/** @param {HTMLElement} el */
function finishMove(el) {
  el.style.removeProperty('scroll-snap-type')
  el.style.removeProperty('opacity')
  motion = destination = undefined
  wrapPending = false
}

/** @param {number} direction @param {MouseEvent} event */
function move(direction, event) {
  const el = track
  if (!canScroll || !el.firstElementChild) return
  const step = el.firstElementChild.getBoundingClientRect().width + parseFloat(getComputedStyle(el).columnGap)
  const end = el.scrollWidth - el.clientWidth
  const from = destination ?? el.scrollLeft
  const atEnd = from >= end - 2
  const wrap = direction > 0 ? atEnd : from <= 2
  const index = atEnd ? Math.ceil((end - 2) / step) : Math.round(from / step)
  const left = wrap ? (direction > 0 ? 0 : end) : gsap.utils.clamp(0, end, (index + direction) * step)
  motion?.kill()
  if (event.detail === 0 || !window.matchMedia(motionQuery).matches) {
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
  const el = track
  motion.kill()
  el.scrollTo({ left: destination, behavior: 'instant' })
  finishMove(el)
}

useScrollMotion((reveal) => {
  reveal([heading], { y: 18 })
  const el = track
  const carousel = el.parentElement
  if (!carousel) return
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

<section class="highlights shell" id="highlights" aria-labelledby="products-heading">
  <h2 id="products-heading" bind:this={heading}>{title}</h2>
  {#if intro}<p class="highlights__intro">{intro}</p>{/if}
  <div class="highlights__carousel">
    <button type="button" class="highlights__arrow" aria-label="Produk sebelumnya" aria-controls="highlights-track" disabled={!canScroll} onclick={(event) => move(-1, event)}>‹</button>
    <ul id="highlights-track" bind:this={track} class="highlights__track" aria-label="Pilihan produk">
      {#each products as product (product.slug)}
        <li>
          <a class="highlights__card" data-product-card="carousel" href={`/p/${product.slug}`}>
            <ProductPhoto src={product.thumbnails[0]} alt="" />
            <span class="highlights__caption">{product.name} {product.type}</span>
            {#if product.priceText}<span class="card-price"><Price now={product.priceText} old={product.priceOldText} /></span>{/if}
          </a>
        </li>
      {/each}
    </ul>
    <button type="button" class="highlights__arrow" aria-label="Produk berikutnya" aria-controls="highlights-track" disabled={!canScroll} onclick={(event) => move(1, event)}>›</button>
  </div>
</section>

<style>
.card-price { display: block; margin-top: 5px; font-size: 17px; }
.highlights { padding-block: clamp(80px, 10vw, 144px) 40px; }
h2 { margin: 0 0 clamp(32px, 5vw, 64px); text-align: center; }
.highlights__intro { max-width: 54ch; text-align: center; margin: -24px auto 40px; }
.highlights__carousel { display: grid; grid-template-columns: 44px minmax(0, 1fr) 44px; align-items: center; gap: clamp(4px, 2vw, 28px); }
.highlights__track { display: grid; grid-auto-flow: column; grid-auto-columns: calc((100% - 48px) / 3); column-gap: 24px; list-style: none; margin: 0; padding: 6px; overflow-x: auto; scroll-snap-type: x mandatory; scroll-padding-inline: 6px; scrollbar-width: none; }
.highlights__track::-webkit-scrollbar { display: none; }
.highlights__track li { min-width: 0; scroll-snap-align: start; }
.highlights__card { display: block; container-type: inline-size; text-align: center; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
a > :global(:is(img, .photo-pending)) { width: 100%; height: auto; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
/* one line, same size for every card: 7cqi fits the longest name ("Emmy Embroidered Mirror Charm", 13.86em) */
.highlights__caption { display: block; margin-top: 20px; font-size: min(clamp(20px, 2.4vw, 28px), 7cqi); line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.highlights__arrow { width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; transition: transform 120ms var(--ease-out); }
.highlights__arrow:focus-visible { opacity: 1 !important; }
.highlights__arrow:disabled { opacity: 0.4; }
@media (hover: hover) and (pointer: fine) { a:hover, button:enabled:hover { opacity: 0.9; } }
@media (max-width: 600px) {
  .highlights { padding-inline: 8px; }
  .highlights__track { grid-auto-columns: 76%; column-gap: 16px; }
}
@media (prefers-reduced-motion: reduce) { a, button { transition: none; } }
</style>

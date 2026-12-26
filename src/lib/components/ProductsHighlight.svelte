<script>
import Price from './Price.svelte'
import ProductPhoto from './ProductPhoto.svelte'
import { onMount, tick } from 'svelte'
import { gsap } from 'gsap'
/** @type {{ title: string, intro?: string, products: Awaited<ReturnType<typeof import('../server/public-data').loadProducts>> }} */
const { products, title, intro = '' } = $props()
import { motionQuery, useScrollMotion } from '../motion/useScrollMotion'

/** @type {HTMLHeadingElement} */
let heading
/** @type {HTMLUListElement} */
let track
/** @type {gsap.core.Tween | undefined} */
let motion
const position = { index: 0 }
let destination = 0
let step = 0
let scrollTimer = 0
let canScroll = $state(false)

onMount(() => {
  const measure = () => {
    const style = getComputedStyle(track)
    const gap = parseFloat(style.columnGap)
    step = (track.firstElementChild?.getBoundingClientRect().width ?? 0) + gap
    // Measure a single set even when the copies are already in the grid.
    canScroll = products.length * step - gap > track.clientWidth - 2 * parseFloat(style.paddingLeft) + 2
  }
  const observer = new ResizeObserver(measure)
  observer.observe(track)
  measure()
  return () => {
    observer.disconnect()
    clearTimeout(scrollTimer)
    stopMove()
  }
})

$effect(() => {
  if (canScroll) tick().then(recenter)
})

// Some touch browsers finish snapping without dispatching scrollend.
function onScroll() {
  clearTimeout(scrollTimer)
  if (!motion) scrollTimer = window.setTimeout(recenter, 100)
}

function recenter() {
  if (!track || !canScroll || motion) return
  const count = products.length
  const index = Math.round(track.scrollLeft / step)
  const first = index % count
  // Back from a trailing copy: put the focused original in that same visible slot.
  const focused = Array.from(track.children).findIndex((card) => card === document.activeElement?.parentElement)
  const acrossSeam = focused >= 0 && focused < first && (count + focused - first) * step < track.clientWidth
  const target = acrossSeam ? first : count + first
  if (target !== index) track.scrollLeft = target * step
}

/** @param {number} direction @param {MouseEvent} event */
function move(direction, event) {
  const el = track
  if (!canScroll) return
  if (!motion) position.index = el.scrollLeft / step
  destination = (motion ? destination : Math.round(position.index)) + direction
  motion?.kill()
  // Keep rapid clicks moving in the requested direction even beyond a full set.
  const wrap = gsap.utils.wrap(products.length, 2 * products.length)
  if (event.detail === 0 || !window.matchMedia(motionQuery).matches) {
    el.scrollLeft = wrap(destination) * step
    finishMove()
    return
  }

  el.style.scrollSnapType = 'none'
  motion = gsap.to(position, {
    index: destination, duration: 0.42,
    ease: 'power3.inOut',
    onUpdate: () => { el.scrollLeft = wrap(position.index) * step },
    onComplete: finishMove,
  })
}

function finishMove() {
  motion = undefined
  recenter()
  track.style.removeProperty('scroll-snap-type')
}

function stopMove() {
  if (!motion) return
  motion.kill()
  finishMove()
}

useScrollMotion((reveal) => {
  reveal([heading], { start: 88, y: 0, duration: 0.48 })
  const el = track
  const carousel = el.parentElement
  if (!carousel) return
  const { left, right } = el.getBoundingClientRect()
  // Animate inside the snap targets so the browser doesn't follow the reveal.
  const cards = Array.from(el.querySelectorAll('a')).filter((card) => {
    const rect = card.getBoundingClientRect()
    return rect.right > left && rect.left < right
  })
  reveal(cards, {
    trigger: carousel, start: 86, x: 0, y: 0, duration: 0.5, stagger: 0.07,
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
    <ul id="highlights-track" bind:this={track} class="highlights__track" aria-label="Pilihan produk"
      onscroll={onScroll} onfocusin={recenter} onpointerdown={stopMove} onwheel={stopMove}>
      <!-- Originals come first in the DOM for return focus. Grid order puts them in the middle. -->
      {#each canScroll ? [0, -1, 1] : [0] as copy (copy)}
        {#each products as product (product.slug)}
          <li style:order={copy} aria-hidden={copy ? 'true' : undefined}>
            <a class="highlights__card" data-product-card="carousel" href={`/p/${product.slug}`} tabindex={copy ? -1 : undefined}>
              <ProductPhoto src={product.thumbnails[0]} alt="" />
              <span class="highlights__caption">{product.name} {product.type}</span>
              {#if product.priceText}<span class="card-price"><Price now={product.priceText} old={product.priceOldText} /></span>{/if}
            </a>
          </li>
        {/each}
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
.highlights__track li { min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; }
.highlights__card { display: block; container-type: inline-size; text-align: center; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
.highlights__card:global([style*="opacity"]) { transition: none; }
a > :global(:is(img, .photo-pending)) { width: 100%; height: auto; aspect-ratio: 3 / 4; object-fit: cover; background: var(--bg-soft); }
/* one line, same size for every card: 7cqi fits the longest name ("Emmy Embroidered Mirror Charm", 13.86em) */
.highlights__caption { display: block; margin-top: 20px; font-size: min(clamp(20px, 2.4vw, 28px), 7cqi); line-height: 1.3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.highlights__arrow { width: 44px; height: 44px; padding: 0; font-size: 48px; line-height: 1; transition: transform 120ms var(--ease-out); }
.highlights__arrow:focus-visible { opacity: 1 !important; }
.highlights__arrow:disabled { visibility: hidden; }
@media (hover: hover) and (pointer: fine) { a:hover, button:enabled:hover { opacity: 0.9; } }
@media (max-width: 600px) {
  .highlights { padding-inline: 8px; }
  /* two whole cards per view: no half-cut neighbours, names wrap instead of being clipped */
  .highlights__carousel { grid-template-columns: 32px minmax(0, 1fr) 32px; gap: 0; }
  .highlights__arrow { width: 32px; font-size: 40px; }
  .highlights__track { grid-auto-columns: calc((100% - 12px) / 2); column-gap: 12px; padding-inline: 0; scroll-padding-inline: 0; }
  .highlights__caption { margin-top: 12px; font-size: 17px; white-space: normal; text-wrap: balance; }
  .card-price { font-size: 15px; }
}
@media (prefers-reduced-motion: reduce) { a, button { transition: none; } }
</style>

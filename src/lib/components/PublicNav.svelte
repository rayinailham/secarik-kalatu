<script>
import { getContext } from 'svelte'
import { pushState } from '$app/navigation'
import { page } from '$app/state'

/** @type {(() => import('lenis').default | null) | undefined} */
const getLenis = getContext('lenis')
const isHome = $derived(page.route.id === '/')
const isHowToOrder = $derived(page.route.id === '/how-to-order')
/** @type {HTMLElement | undefined} */
let header = $state()
let stickyHome = $state(false)
let overHero = $state(true)

$effect(() => {
  const nav = header
  if (!isHome || !nav) return
  const hero = document.getElementById('hero')
  if (!hero) return

  // The server renders an absolute overlay; hydration keeps it sticky without taking up hero space.
  overHero = hero.getBoundingClientRect().bottom > nav.offsetHeight
  stickyHome = true
  const observer = new IntersectionObserver(([entry]) => {
    overHero = entry.isIntersecting
  }, { rootMargin: `-${nav.offsetHeight}px 0px 0px 0px` })
  observer.observe(hero)
  return () => {
    observer.disconnect()
    stickyHome = false
    overHero = true
  }
})

const showBrand = $derived(!isHome || !overHero)

/** @param {MouseEvent} event */
function onBrandClick(event) {
  if (!isHome || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = getLenis?.()
  if (lenis) lenis.scrollTo(0, { immediate: reduced })
  else window.scrollTo({ top: 0, behavior: reduced ? 'instant' : 'smooth' })
  if (window.location.hash) {
    pushState('/', page.state)
  }
}

/** @param {MouseEvent} event */
function onCatalogClick(event) {
  if (!isHome || event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const target = document.getElementById('catalog')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const lenis = getLenis?.()
  if (target) {
    if (lenis) lenis.scrollTo(target, { immediate: reduced })
    else target.scrollIntoView({ behavior: reduced ? 'instant' : 'smooth' })
    document.getElementById('catalog-heading')?.focus({ preventScroll: true })
  }
  if (window.location.hash !== '#catalog') {
    pushState('/#catalog', page.state)
  }
}
</script>

<header bind:this={header} class="site-header"
  class:home={isHome} class:sticky-home={isHome && stickyHome} class:over-hero={isHome && overHero}>
  <nav class="site-nav shell" aria-label="Navigasi utama">
    <a
      class="site-nav__brand"
      class:is-hidden={!showBrand}
      href="/"
      aria-label="secarik.kalatu, ke beranda"
      aria-hidden={!showBrand ? 'true' : undefined}
      tabindex={!showBrand ? -1 : undefined}
      onclick={onBrandClick}
    >
      <img src="/brand/logo-kalatu.webp" width="501" height="244" alt="" />
    </a>
    <div class="site-nav__links">
      <a class="site-nav__link" href="/#catalog" data-sveltekit-keepfocus onclick={onCatalogClick}>Catalog</a>
      <a class="site-nav__link" href="/how-to-order" aria-current={isHowToOrder ? 'page' : undefined}>How to Order</a>
    </div>
  </nav>
</header>

<style>
.site-header {
  position: sticky;
  top: 0;
  z-index: 40;
  padding-top: env(safe-area-inset-top, 0px);
  background: var(--bg-soft);
  border-bottom: 1px solid var(--line);
  transition: background-color 220ms var(--ease-out), border-color 220ms var(--ease-out);
}
.site-header.home {
  position: absolute;
  inset-inline: 0;
}
.site-header.sticky-home {
  position: sticky;
  margin-bottom: calc(-1 * var(--site-nav-height));
}
.site-header.over-hero {
  background: transparent;
  border-bottom-color: transparent;
}
.site-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
  padding-inline: max(var(--gutter), env(safe-area-inset-left, 0px)) max(var(--gutter), env(safe-area-inset-right, 0px));
}
.site-nav__brand {
  display: inline-flex;
  align-items: center;
  justify-content: flex-start;
  min-width: 44px;
  min-height: 44px;
  flex: none;
  opacity: 0.9;
  transition: opacity 220ms var(--ease-out), visibility 220ms var(--ease-out);
}
.site-nav__brand.is-hidden {
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
}
.site-nav__brand img {
  width: auto;
  height: 20px;
}
.site-nav__links {
  position: relative;
  isolation: isolate;
  display: flex;
  align-items: center;
  gap: clamp(4px, 1.8vw, 18px);
  margin-inline-start: auto;
  padding-inline: 4px;
  border: 1px solid transparent;
  border-radius: 4px;
}
.site-nav__links::before {
  content: '';
  position: absolute;
  z-index: -1;
  inset: -18px -18px;
  pointer-events: none;
  background: radial-gradient(ellipse closest-side at center,
    rgba(238, 229, 213, 0.94) 45%,
    rgba(238, 229, 213, 0.86) 70%,
    rgba(238, 229, 213, 0.42) 86%,
    rgba(238, 229, 213, 0) 100%);
  opacity: 0;
  transition: opacity 220ms var(--ease-out);
}
.over-hero .site-nav__links::before {
  opacity: 1;
}
.over-hero .site-nav__link {
  color: #4b3b35;
  text-shadow: 0 0 3px #f8f0df, 0 0 8px rgba(248, 240, 223, 0.8);
}
.site-nav__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding-inline: 10px;
  font-size: clamp(16px, 1.5vw, 18px);
  line-height: 1.2;
  white-space: nowrap;
  color: var(--ink);
  transition: color 180ms var(--ease-out), opacity 180ms var(--ease-out);
}
.site-nav__link[aria-current='page']::after {
  content: '';
  position: absolute;
  left: 10px;
  right: 10px;
  bottom: 9px;
  height: 1px;
  background: var(--ink);
}
@media (hover: hover) and (pointer: fine) {
  .site-nav__brand:hover,
  .site-nav__link:hover {
    opacity: 0.72;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .over-hero .site-nav__links {
    background: var(--bg-soft);
    border-color: var(--line);
  }
  .over-hero .site-nav__links::before { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .site-header,
  .site-nav__links::before,
  .site-nav__brand,
  .site-nav__link {
    transition: none;
  }
}
</style>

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
    {#if !isHome}
      <a class="site-nav__brand" href="/" aria-label="secarik.kalatu, ke beranda">
        <img src="/brand/logo-kalatu.webp" width="501" height="244" alt="" />
      </a>
    {/if}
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
  background: var(--bg);
  border-bottom: 1px solid var(--line);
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
.over-hero .site-nav__link {
  color: #fff;
  text-shadow: 0 1px 3px #261c17, 0 0 6px #261c17, 0 0 12px rgba(38, 28, 23, 0.8);
}
.over-hero .site-nav__link:focus-visible {
  outline-color: #fff;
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
  transition: opacity 160ms var(--ease-out);
}
.site-nav__brand img {
  width: auto;
  height: 22px;
}
.site-nav__links {
  display: flex;
  align-items: center;
  gap: clamp(8px, 2.5vw, 24px);
  margin-inline-start: auto;
}
.site-nav__link {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  padding-inline: 8px;
  font-size: clamp(16px, 1.5vw, 18px);
  line-height: 1.2;
  white-space: nowrap;
  color: var(--ink);
  transition: opacity 160ms var(--ease-out);
}
.site-nav__link[aria-current='page']::after {
  content: '';
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 9px;
  height: 1px;
  background: var(--ink);
}
@media (hover: hover) and (pointer: fine) {
  .site-nav__brand:hover,
  .site-nav__link:hover {
    opacity: 0.72;
  }
  .over-hero .site-nav__link:hover {
    opacity: 1;
    text-decoration: underline;
    text-underline-offset: 4px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .site-nav__brand,
  .site-nav__link {
    transition: none;
  }
}
</style>

<script>
import { getContext } from 'svelte'
import { pushState } from '$app/navigation'
import { page } from '$app/state'

/** @type {(() => import('lenis').default | null) | undefined} */
const getLenis = getContext('lenis')
const isHome = $derived(page.route.id === '/')
const isHowToOrder = $derived(page.route.id === '/how-to-order')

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

<header class="site-header">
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
}
@media (prefers-reduced-motion: reduce) {
  .site-nav__brand,
  .site-nav__link {
    transition: none;
  }
}
</style>

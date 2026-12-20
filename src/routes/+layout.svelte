<script>
import { afterNavigate, onNavigate, replaceState } from '$app/navigation'
import { page } from '$app/state'
import { onMount, setContext } from 'svelte'
import PublicNav from '$lib/components/PublicNav.svelte'
import SiteFooter from '$lib/components/SiteFooter.svelte'
import CustomScrollbar from '$lib/components/CustomScrollbar.svelte'
import { useLenis } from '$lib/motion/useLenis'
import { motionQuery } from '$lib/motion/useScrollMotion'
import '../styles/global.css'

const { children } = $props()
const admin = $derived(page.route.id?.startsWith('/admin') || page.url.pathname.startsWith('/admin'))
const showPublicNav = $derived(
  !admin &&
  page.status < 400 &&
  (page.route.id === '/' || page.route.id === '/p/[slug]' || page.route.id === '/how-to-order')
)
const settings = $derived(admin ? undefined : page.data.settings)
const storefront = $derived(admin ? undefined : page.data.storefront)
const organization = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://secarik-kalatu.vercel.app/#organization",
  "name": "secarik.kalatu",
  "url": "https://secarik-kalatu.vercel.app/",
  "logo": "https://secarik-kalatu.vercel.app/brand/logo-kalatu.webp",
  "image": "https://secarik-kalatu.vercel.app/og.jpg",
  "slogan": "for a little more life",
  "description": "Upcycling leftover fabrics into your next little treasure. Book accessories dan tas dari kain sisa produksi, slow-made di Jombang.",
  "parentOrganization": {
    "@type": "Organization",
    "name": "Kalatu"
  },
  "address": {
    "@type": "PostalAddress",
    "addressRegion": "Jawa Timur",
    "addressLocality": "Kabupaten Jombang",
    "addressCountry": "ID"
  }
}
const organizationMeta = $derived(settings
  ? '<script type="application/ld+json">' + JSON.stringify({
    ...organization, image: new URL(storefront?.og.src ?? organization.image, organization.url).href, slogan: storefront?.tagline ?? organization.slogan, email: settings.email, telephone: '+' + settings.whatsapp,
    sameAs: [settings.tiktok, settings.instagram],
  }).replaceAll('<', '\\u003c') + '</' + 'script>'
  : '')

/** @type {import('lenis').default | null} */
let lenis = $state.raw(null)
setContext('lenis', () => lenis)

/** @type {ViewTransition | undefined} */
let activeTransition

function syncCatalog() {
  if (page.url.pathname !== '/' || page.url.hash !== '#catalog') return
  const scrollAndFocus = () => {
    if (page.url.pathname !== '/' || page.url.hash !== '#catalog') return
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'instant' })
    document.getElementById('catalog-heading')?.focus({ preventScroll: true })
    lenis?.scrollTo(window.scrollY, { immediate: true, force: true })
  }
  scrollAndFocus()
  setTimeout(scrollAndFocus, 0)
}

/** @param {string} path @param {'catalog' | 'carousel'} lane */
function productCard(path, lane) {
  return /** @type {HTMLAnchorElement | null} */ (document.querySelector(`a[data-product-card="${lane}"][href="${CSS.escape(path)}"]`))
}

/** @param {Element | null | undefined} card */
function carouselTrack(card) {
  return card?.closest('.highlights__track')
}

onNavigate((navigation) => {
  const { from, to, type, complete } = navigation
  const opening = from?.route.id === '/' && to.route.id === '/p/[slug]'
  const returning = from?.route.id === '/p/[slug]' && to.route.id === '/'
  if (!opening && !returning) return

  activeTransition?.skipTransition()
  lenis?.scrollTo(window.scrollY, { immediate: true, force: true })
  const target = type === 'link' ? navigation.event.target : null
  const clickedCard = /** @type {HTMLAnchorElement | null} */ (
    target instanceof Element ? target.closest('a[data-product-card]') : null
  )
  /** @type {App.PageState['productOrigin']} */
  let origin = page.state.productOrigin
  if (opening) {
    const track = carouselTrack(clickedCard)
    origin = clickedCard ? {
      card: track ? 'carousel' : 'catalog',
      top: clickedCard.getBoundingClientRect().top,
      left: track?.scrollLeft ?? 0,
    } : undefined
  }

  /** @type {HTMLAnchorElement | null} */
  let returnCard = null
  async function settle() {
    if (opening && origin && page.status < 400) {
      replaceState('', { ...page.state, productOrigin: origin })
    }
    if (returning && from) {
      const fromHeader = target instanceof Element && !!target.closest('.site-header')
      if (fromHeader) {
        syncCatalog()
        lenis?.scrollTo(window.scrollY, { immediate: true, force: true })
        return
      }
      if (type === 'popstate' && to.url.hash === '#catalog') {
        // Kit applies fragment focus in a timer when restoring a history entry.
        await new Promise((resolve) => setTimeout(resolve, 0))
        if (page.url.href !== to.url.href) return
      }
      const lane = type === 'popstate' ? origin?.card ?? 'catalog' : 'catalog'
      returnCard = productCard(from.url.pathname, lane)
      if (returnCard && origin) {
        if (type === 'popstate') {
          carouselTrack(returnCard)?.scrollTo({ left: origin.left, behavior: 'instant' })
        } else if (origin.card === 'catalog') {
          window.scrollBy({ top: returnCard.getBoundingClientRect().top - origin.top, behavior: 'instant' })
        } else {
          returnCard.scrollIntoView({ block: 'center', behavior: 'instant' })
        }
        returnCard.focus({ preventScroll: true })
      } else if (type === 'popstate') {
        document.getElementById('catalog-heading')?.focus({ preventScroll: true })
      } else {
        syncCatalog()
      }
    }
    lenis?.scrollTo(window.scrollY, { immediate: true, force: true })
  }

  if (!document.startViewTransition || !matchMedia(motionQuery).matches ||
      (type === 'link' && navigation.event.detail === 0)) {
    complete.then(settle, () => {})
    return
  }

  // Plain crossfade only. The shared-photo morph was removed (owner 2026-12-12: the photo
  // sliding into place read as cheap).
  return new Promise((resolve) => {
    let view
    try {
      view = document.startViewTransition(async () => {
        resolve()
        await complete
        await settle()
      })
    } catch {
      resolve()
      complete.then(settle, () => {})
      return
    }
    activeTransition = view
    view.finished.catch(() => {}).then(() => {
      if (activeTransition === view) activeTransition = undefined
    })
  })
})

afterNavigate(({ from, to }) => {
  if (to.route.id?.startsWith('/admin')) {
    scroll?.destroy()
    scroll = undefined
    lenis = null
    return
  }
  if (!scroll) {
    scroll = useLenis()
    lenis = scroll.lenis
  }
  lenis?.resize()
  if (to.url.pathname === '/') {
    if (from?.route.id !== '/p/[slug]') {
      syncCatalog()
      lenis?.scrollTo(window.scrollY, { immediate: true, force: true })
    }
  }
  else {
    if (from) {
      const heading = document.getElementById('product-heading') ?? document.getElementById('guide-heading') ?? document.getElementById('error-heading')
      heading?.focus({ preventScroll: true })
    }
  }
})

/** @type {ReturnType<typeof useLenis> | undefined} */
let scroll

onMount(() => {
  return () => {
    scroll?.destroy()
    lenis = null
  }
})
</script>

<svelte:head>
  {@html organizationMeta}
  <meta name="theme-color" content="#ffffff" />
  <meta name="author" content="Kalatu" />
  <meta name="robots" content={admin || page.status >= 400 ? 'noindex' : 'index, follow, max-image-preview:large, max-snippet:-1'} />
  <meta name="format-detection" content="telephone=no" />

  <link rel="icon" href="/favicon.ico" sizes="48x48" />
  <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
  <link rel="preload" as="font" type="font/woff" href="/fonts/Essays1743.woff" crossorigin="anonymous" />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/fraunces-400.woff2" crossorigin="anonymous" />

  <meta property="og:site_name" content="secarik.kalatu" />
  <meta property="og:locale" content="id_ID" />
  <meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#if showPublicNav}<PublicNav />{/if}
<main class="page">
  {@render children()}
</main>
{#if settings && storefront}
  <SiteFooter {settings} store={storefront} />
{/if}
{#if !admin}<CustomScrollbar {lenis} />{/if}

<style>
.page {
  position: relative;
  min-height: 100dvh;
  background: var(--bg);
  color: var(--ink);
}
</style>

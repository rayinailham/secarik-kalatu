<script>
import { onMount, tick } from 'svelte'
import { navigating } from '$app/state'
import AdminEntry from '$lib/components/AdminEntry.svelte'
import IntroSection from '$lib/components/IntroSection.svelte'
import HeroSection from '$lib/components/HeroSection.svelte'
import ProductsHighlight from '$lib/components/ProductsHighlight.svelte'
import CatalogGrid from '$lib/components/CatalogGrid.svelte'
import FaqAccordion from '$lib/components/FaqAccordion.svelte'
/** @type {{ data: import('./$types').PageData }} */
const { data } = $props()
const store = $derived(data.storefront)
const socialImage = $derived(new URL(store.og.src ?? '/og.jpg', 'https://secarik-kalatu.vercel.app/').href)
let showIntro = $state(false)
let showAdmin = $state(false)

onMount(() => {
  const redirectLegacyProduct = () => {
    const slug = window.location.hash.match(/^#\/p\/([a-z0-9-]+)$/)?.[1]
    if (slug) window.location.replace(`/p/${slug}`)
    return !!slug
  }

  const legacy = redirectLegacyProduct()
  const revealAdmin = () => showAdmin = true
  showIntro = !legacy && !navigating.to && !window.__introDone
  window.addEventListener('intro-done', revealAdmin)
  tick().then(() => { if (!legacy && (!showIntro || window.__introDone)) revealAdmin() })
  window.addEventListener('hashchange', redirectLegacyProduct)
  return () => {
    window.removeEventListener('hashchange', redirectLegacyProduct)
    window.removeEventListener('intro-done', revealAdmin)
  }
})
</script>

<svelte:head>
  <title>{store.title}</title>
  <meta name="description" content={store.description} />
  <link rel="canonical" href="https://secarik-kalatu.vercel.app/" />
  <link rel="preload" as="image" href={store.hero.src} imagesrcset={store.hero.srcset} imagesizes="100vw" fetchpriority="high" />

  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://secarik-kalatu.vercel.app/" />
  <meta property="og:title" content={store.socialTitle} />
  <meta property="og:description" content={store.socialDescription} />
  <meta property="og:image" content={socialImage} />
  <meta property="og:image:type" content={store.og.src?.endsWith('.webp') ? 'image/webp' : 'image/jpeg'} />
  <meta property="og:image:width" content={String(store.og.width)} />
  <meta property="og:image:height" content={String(store.og.height)} />
  <meta property="og:image:alt" content={store.socialAlt} />

  <meta name="twitter:title" content={store.socialTitle} />
  <meta name="twitter:description" content={store.socialDescription} />
  <meta name="twitter:image" content={socialImage} />
  <meta name="twitter:image:alt" content={store.socialAlt} />
</svelte:head>

{#if showIntro}
  <IntroSection hero={store.hero} />
{/if}
<HeroSection settings={data.settings} {store} />
{#if showAdmin}<AdminEntry tone="light" />{/if}
{#if store.showHighlights && data.products.some((product) => product.highlight)}
  <ProductsHighlight title={store.productsHeading} products={data.products.filter((product) => product.highlight)} />
{/if}
<CatalogGrid products={data.products} title={store.catalogHeading} intro={store.catalogIntro} />
{#if data.faq.length}<FaqAccordion entries={data.faq} title={store.faqHeading} />{/if}

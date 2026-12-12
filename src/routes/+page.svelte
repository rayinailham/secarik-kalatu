<script>
import { onMount, tick } from 'svelte'
import { navigating } from '$app/state'
import AdminEntry from '$lib/components/AdminEntry.svelte'
import IntroSection from '$lib/components/IntroSection.svelte'
import HeroSection from '$lib/components/HeroSection.svelte'
import ProductsHighlight from '$lib/components/ProductsHighlight.svelte'
import CatalogGrid from '$lib/components/CatalogGrid.svelte'
import FaqAccordion from '$lib/components/FaqAccordion.svelte'
import { HERO_SRC, HERO_SRCSET } from '$lib/hero'

const title = 'secarik.kalatu | Book Accessories & Tas dari Kain Sisa, Slow-made di Jombang'
const description = 'secarik.kalatu by Kalatu: upcycling leftover fabrics into your next little treasure. Book sleeves, book pouch, book band, dan tas dari kain sisa produksi. Slow-made, upcycled, less-waste. Pesan lewat WhatsApp.'
const socialTitle = 'secarik.kalatu | for a little more life'
const socialDescription = 'Upcycling leftover fabrics into your next little treasure. Slow-made di Jombang, Jawa Timur.'
const socialImage = 'https://secarik-kalatu.vercel.app/og.jpg'
const socialImageAlt = 'Tumpukan kain sisa produksi berwarna krem, hijau, dan abu-abu'
/** @type {{ data: import('./$types').PageData }} */
const { data } = $props()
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
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href="https://secarik-kalatu.vercel.app/" />
  <link rel="preload" as="image" href={HERO_SRC} imagesrcset={HERO_SRCSET} imagesizes="100vw" fetchpriority="high" />

  <meta property="og:type" content="website" />
  <meta property="og:url" content="https://secarik-kalatu.vercel.app/" />
  <meta property="og:title" content={socialTitle} />
  <meta property="og:description" content={socialDescription} />
  <meta property="og:image" content={socialImage} />
  <meta property="og:image:type" content="image/jpeg" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content={socialImageAlt} />

  <meta name="twitter:title" content={socialTitle} />
  <meta name="twitter:description" content={socialDescription} />
  <meta name="twitter:image" content={socialImage} />
  <meta name="twitter:image:alt" content={socialImageAlt} />
</svelte:head>

{#if showIntro}
  <IntroSection />
{/if}
<HeroSection settings={data.settings} />
{#if showAdmin}<AdminEntry tone="light" />{/if}
{#if data.products.some((product) => product.highlight)}
  <ProductsHighlight products={data.products.filter((product) => product.highlight)} />
{/if}
<CatalogGrid products={data.products} />
{#if data.faq.length}<FaqAccordion entries={data.faq} />{/if}

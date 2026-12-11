<script>
import AdminEntry from '$lib/components/AdminEntry.svelte'
import ProductDetail from '$lib/components/ProductDetail.svelte'

/** @type {{ data: import('./$types').PageData }} */
const { data } = $props()
const { product } = $derived(data)
const productName = $derived(`${product.name} ${product.type}`)
const title = $derived(`${productName} | secarik.kalatu`)
const canonical = $derived(`https://secarik-kalatu.vercel.app/p/${product.slug}`)
const image = $derived(new URL(product.photos[0] ?? '/og.jpg', canonical).href)
const imageAlt = $derived(product.photos.length ? productName : 'Tumpukan kain sisa produksi berwarna krem, hijau, dan abu-abu')
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={product.descId} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={canonical} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={product.descId} />
  <meta property="og:image" content={image} />
  <meta property="og:image:alt" content={imageAlt} />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={product.descId} />
  <meta name="twitter:image" content={image} />
  <meta name="twitter:image:alt" content={imageAlt} />
</svelte:head>

<AdminEntry />
{#key product.slug}
  <ProductDetail {product} settings={data.settings} />
{/key}

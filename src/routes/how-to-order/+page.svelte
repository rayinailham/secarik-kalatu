<script>
import { whatsappLink } from '$lib/contact'
import { faqPlainSummary } from '$lib/faq'
import FaqBody from '$lib/components/FaqBody.svelte'
import GuideMedia from '$lib/components/GuideMedia.svelte'

/** @type {{ data: import('./$types').PageData }} */
const { data } = $props()
const guide = $derived(data.guide)
const store = $derived(data.storefront)
const heading = $derived(guide?.title.trim() || 'How To Order')
const media = $derived(guide?.media ?? [])
const hasBody = $derived(Boolean(guide?.body?.trim()))
const hasContent = $derived(hasBody || media.length > 0)
const description = $derived(
  (hasBody && guide ? faqPlainSummary(guide.body) : '') || store.description
)
const canonical = 'https://secarik-kalatu.vercel.app/how-to-order'
const socialImage = $derived(new URL(store.og.src ?? '/og.jpg', canonical).href)
</script>

<svelte:head>
  <title>{heading} | secarik.kalatu</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={canonical} />
  <meta property="og:type" content="website" />
  <meta property="og:url" content={canonical} />
  <meta property="og:title" content={`${heading} | secarik.kalatu`} />
  <meta property="og:description" content={description} />
  <meta property="og:image" content={socialImage} />
  <meta property="og:image:alt" content={store.socialAlt} />
  <meta name="twitter:title" content={`${heading} | secarik.kalatu`} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={socialImage} />
  <meta name="twitter:image:alt" content={store.socialAlt} />
</svelte:head>

<article class="guide shell" aria-labelledby="guide-heading">
  <a href="/#catalog" data-sveltekit-keepfocus class="guide__back">‹ Catalog</a>
  <h1 id="guide-heading" tabindex="-1">{heading}</h1>
  {#if hasContent && guide}
    {#if hasBody}
      <div class="guide__body">
        <FaqBody body={guide.body} anchorBase="/" />
      </div>
    {/if}
    {#if media.length}
      <GuideMedia items={media} title={heading} />
    {/if}
  {:else}
    <div class="guide__empty">
      <p>Panduan pemesanan belum tersedia. Silakan hubungi kami lewat WhatsApp atau lihat katalog produk.</p>
      <div class="guide__actions">
        <a
          class="guide__action"
          href={whatsappLink(data.settings.whatsapp, 'hai kak! aku mau tanya cara pesan produk Kalatu')}
          target="_blank"
          rel="noopener noreferrer"
        >Tanya MinKala</a>
        <a class="guide__action" href="/#catalog" data-sveltekit-keepfocus>Lihat katalog</a>
      </div>
    </div>
  {/if}
</article>

<style>
.guide {
  padding-block: 24px clamp(64px, 10vw, 128px);
}
.guide__back {
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  margin-bottom: clamp(24px, 5vw, 48px);
  font-size: 22px;
  transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out);
}
h1 {
  margin: 0 0 clamp(24px, 4vw, 40px);
}
.guide__body,
.guide__empty {
  max-width: 72ch;
  font-size: clamp(18px, 2vw, 21px);
}
.guide__empty p {
  margin: 0;
}
.guide__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;
}
.guide__action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 8px 20px;
  border: 1px solid var(--ink);
  transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .guide__back:hover,
  .guide__action:hover {
    opacity: 0.9;
  }
}
@media (prefers-reduced-motion: reduce) {
  .guide__back,
  .guide__action {
    transition: none;
  }
}
</style>

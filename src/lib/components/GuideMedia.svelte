<script>
// Ordered photo/video gallery for the public /how-to-order guide.
// Renders only items with a verified project bucket URL; preserves natural aspect ratio.
import { isSafeGuideMediaPath } from '$lib/faq-media'

/** @type {{ items: import('$lib/faq-media').PublicGuideMedia[], title: string }} */
const { items, title } = $props()
const validItems = $derived(items.filter((item) => Boolean(item.url) && isSafeGuideMediaPath(item.path)))
const single = $derived(validItems.length === 1)
const singlePortrait = $derived(
  single &&
  typeof validItems[0].width === 'number' &&
  typeof validItems[0].height === 'number' &&
  validItems[0].height > validItems[0].width
)
</script>

{#if validItems.length}
  <section class="guide-media" aria-label={`Media panduan ${title}`}>
    <div class="guide-media__grid" class:is-single={single} class:is-portrait={singlePortrait}>
      {#each validItems as item, index (item.id)}
        {@const aspect = item.width && item.height ? `aspect-ratio: ${item.width} / ${item.height};` : undefined}
        <figure class="guide-media__item">
          <div class="guide-media__frame">
            {#if item.kind === 'video'}
              <!-- svelte-ignore a11y_media_has_caption (supplementary video accompanying the editable text instructions) -->
              <video
                src={item.url}
                controls
                preload="none"
                playsinline
                width={item.width ?? undefined}
                height={item.height ?? undefined}
                style={aspect}
                aria-label={item.caption || `${title}, video panduan ${index + 1}`}
              ></video>
            {:else}
              <img
                src={item.url}
                alt={item.caption || `${title}, foto panduan ${index + 1}`}
                width={item.width ?? undefined}
                height={item.height ?? undefined}
                style={aspect}
                loading="lazy"
                decoding="async"
              />
            {/if}
          </div>
          {#if item.caption}
            <figcaption class="guide-media__caption">{item.caption}</figcaption>
          {/if}
        </figure>
      {/each}
    </div>
  </section>
{/if}

<style>
.guide-media {
  margin-top: clamp(32px, 5vw, 56px);
}
.guide-media__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
  gap: clamp(20px, 3vw, 32px);
  align-items: start;
  max-width: 960px;
}
.guide-media__grid.is-single {
  grid-template-columns: minmax(0, 1fr);
  max-width: 640px;
}
.guide-media__grid.is-single.is-portrait {
  max-width: 440px;
}
.guide-media__item {
  margin: 0;
}
.guide-media__frame {
  background: var(--bg-soft);
  border: 1px solid var(--line);
  overflow: hidden;
}
.guide-media__frame > :is(img, video) {
  display: block;
  width: 100%;
  height: auto;
}
.guide-media__frame > video:not([width]) {
  min-height: 180px;
}
.guide-media__caption {
  margin-top: 10px;
  font-size: 16px;
  line-height: 1.45;
  color: var(--ink-soft);
  overflow-wrap: anywhere;
}
</style>

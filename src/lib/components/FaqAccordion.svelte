<script>
import FaqBody from './FaqBody.svelte'

/** @type {{ title: string, entries: Awaited<ReturnType<typeof import('$lib/server/public-data').loadFaq>> }} */
const { entries, title } = $props()
</script>

<section class="faq shell" id="faq" aria-labelledby="faq-heading">
  <h2 id="faq-heading" class="visually-hidden">{title}</h2>
  {#each entries as entry (entry.id)}
    <details>
      <summary><span aria-hidden="true">›</span> {entry.title}</summary>
      <div class="faq__content"><FaqBody body={entry.body} /></div>
    </details>
  {/each}
</section>

<style>
.faq { padding-block: clamp(32px, 5vw, 64px); scroll-margin-top: calc(var(--nav-height, 0px) + 20px); }
details { border-bottom: 1px solid var(--line); }
summary { display: flex; align-items: center; gap: 12px; padding-block: 14px; min-height: 56px; cursor: pointer; list-style: none; font-size: clamp(22px, 3vw, 28px); line-height: 1.3; text-wrap: balance; transition: transform 160ms var(--ease-out); }
summary::-webkit-details-marker { display: none; }
summary > span { display: inline-block; transition: transform 180ms var(--ease-out); }
details[open] > summary > span { transform: rotate(90deg); }
.faq__content { max-width: 76ch; padding: 0 0 24px 28px; font-size: clamp(18px, 2vw, 21px); }
@media (hover: hover) and (pointer: fine) { summary:hover { text-decoration: underline; text-underline-offset: 5px; } }
@media (prefers-reduced-motion: no-preference) {
  @supports (interpolate-size: allow-keywords) and selector(details::details-content) {
    .faq { interpolate-size: allow-keywords; }
    details::details-content {
      block-size: 0;
      overflow: clip;
      transition: block-size 200ms var(--ease-out), content-visibility 200ms allow-discrete;
    }
    details[open]::details-content { block-size: auto; transition-duration: 280ms; }
  }
}
</style>

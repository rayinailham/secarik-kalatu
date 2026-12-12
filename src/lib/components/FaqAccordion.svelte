<script>
import { faqBlocks, faqInline } from '$lib/faq'

/** @type {{ title: string, entries: Awaited<ReturnType<typeof import('$lib/server/public-data').loadFaq>> }} */
const { entries, title } = $props()
</script>

{#snippet inline(text)}
  {#each faqInline(text) as token}
    {#if token.type === 'link'}
      <a href={token.href} target={token.href?.startsWith('http') ? '_blank' : undefined} rel="noopener noreferrer">{token.text}</a>
    {:else if token.type === 'strong'}
      <strong>{token.text}</strong>
    {:else if token.type === 'em'}
      <em>{token.text}</em>
    {:else}{token.text}{/if}
  {/each}
{/snippet}

<section class="faq shell" id="faq" aria-labelledby="faq-heading">
  <h2 id="faq-heading" class="visually-hidden">{title}</h2>
  {#each entries as entry (entry.id)}
    <details>
      <summary><span aria-hidden="true">›</span> {entry.title}</summary>
      <div class="faq__content">
        {#each faqBlocks(entry.body) as block}
          {#if block.type === 'ul' || block.type === 'ol'}
            <svelte:element this={block.type}>
              {#each block.lines as line}<li>{@render inline(line)}</li>{/each}
            </svelte:element>
          {:else if block.type === 'h3'}
            <h3>{@render inline(block.lines[0])}</h3>
          {:else}
            <p>
              {#each block.lines as line, index}
                {#if index}<br />{/if}{@render inline(line)}
              {/each}
            </p>
          {/if}
        {/each}
      </div>
    </details>
  {/each}
</section>

<style>
.faq { padding-block: clamp(32px, 5vw, 64px); }
details { border-bottom: 1px solid var(--line); }
summary { display: flex; align-items: center; gap: 12px; padding-block: 14px; min-height: 56px; cursor: pointer; list-style: none; font-size: clamp(22px, 3vw, 28px); line-height: 1.3; text-wrap: balance; transition: transform 160ms var(--ease-out); }
summary::-webkit-details-marker { display: none; }
summary > span { display: inline-block; transition: transform 180ms var(--ease-out); }
details[open] > summary > span { transform: rotate(90deg); }
.faq__content { max-width: 76ch; padding: 0 0 24px 28px; font-size: clamp(18px, 2vw, 21px); }
p, ol, ul { margin: 0 0 20px; }
ol, ul { padding-left: 1.4em; }
li + li { margin-top: 12px; }
h3 { font-size: 24px; font-weight: 400; margin: 28px 0 16px; text-wrap: balance; }
.faq__content > :last-child { margin-bottom: 0; }
a { text-decoration: underline; text-underline-offset: 4px; overflow-wrap: anywhere; }
@media (hover: hover) and (pointer: fine) { a:hover { opacity: 0.9; } summary:hover { text-decoration: underline; text-underline-offset: 5px; } }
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

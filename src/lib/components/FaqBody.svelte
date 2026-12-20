<script>
// FAQ answer markup, shared by the web accordion, /how-to-order, and the admin FAQ editor.
import { faqBlocks, faqHref, faqInline } from '$lib/faq'

/** @type {{ body: string, anchorBase?: string }} */
const { body, anchorBase = '' } = $props()
</script>

{#snippet inline(text)}
  {#each faqInline(text) as token}
    {#if token.type === 'link'}
      {@const href = faqHref(token.href ?? '', anchorBase)}
      {@const external = href.startsWith('http')}
      <a {href} target={external ? '_blank' : undefined} rel={external ? 'noopener noreferrer' : undefined}>{token.text}</a>
    {:else if token.type === 'strong'}
      <strong>{token.text}</strong>
    {:else if token.type === 'em'}
      <em>{token.text}</em>
    {:else}{token.text}{/if}
  {/each}
{/snippet}

{#each faqBlocks(body) as block}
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

<style>
p, ol, ul { margin: 0 0 20px; }
ol, ul { padding-left: 1.4em; }
li + li { margin-top: 12px; }
h3 { font-size: 24px; font-weight: 400; margin: 28px 0 16px; text-wrap: balance; }
:is(p, ol, ul, h3):last-child { margin-bottom: 0; }
a { text-decoration: underline; text-underline-offset: 4px; overflow-wrap: anywhere; }
@media (hover: hover) and (pointer: fine) { a:hover { opacity: 0.9; } }
</style>

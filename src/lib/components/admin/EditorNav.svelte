<script>
import { onMount } from 'svelte'

/** @type {{ sections: { id: string, label: string }[] }} */
const { sections } = $props()
let active = $state('information')
/** @type {HTMLElement} */
let nav

onMount(() => {
  const update = () => {
    const line = nav.getBoundingClientRect().bottom + 28
    if (Math.ceil(window.scrollY + innerHeight) >= document.documentElement.scrollHeight) {
      active = sections.at(-1)?.id ?? 'information'
      return
    }
    active = sections.findLast(({ id }) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= line)?.id ?? sections[0].id
  }
  update()
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  return () => {
    window.removeEventListener('scroll', update)
    window.removeEventListener('resize', update)
  }
})

$effect(() => {
  const link = nav?.querySelector('[aria-current]')
  if (link && (link.getBoundingClientRect().left < nav.getBoundingClientRect().left ||
      link.getBoundingClientRect().right > nav.getBoundingClientRect().right)) {
    nav.scrollLeft += link.getBoundingClientRect().left - nav.getBoundingClientRect().left - 12
  }
})
</script>

<nav bind:this={nav} class="editor-nav" aria-label="Bagian produk">
  {#each sections as { id, label } (id)}
    <a href={`#${id}`} aria-current={active === id ? 'location' : undefined}>{label}</a>
  {/each}
</nav>

<style>
.editor-nav { position: sticky; top: var(--admin-header-height); z-index: 4; display: flex; overflow-x: auto; scrollbar-width: thin; gap: 12px; margin-bottom: 16px; padding: 0 10px; border: 1px solid var(--admin-line); border-radius: 8px; background: #fff; }
a { display: flex; flex: 0 0 auto; align-items: center; min-height: 46px; padding: 0 8px; border-bottom: 2px solid transparent; }
a[aria-current] { border-color: var(--admin-copper); color: var(--admin-copper); font-weight: 650; }
a:focus-visible { outline-offset: -3px; }
</style>

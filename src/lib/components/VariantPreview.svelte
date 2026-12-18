<script>
import ProductPhoto from './ProductPhoto.svelte'
import { getContext, onMount } from 'svelte'
import { orderMessage, whatsappLink } from '../contact'

/** @typedef {Awaited<ReturnType<typeof import('../server/public-data').loadProducts>>[number]} Product */
/** @type {{ product: Product, settings: import('../contact').Settings, variant: Product['variants'][number], thumbnail: string | null, animateOpen: boolean, onClose: () => void }} */
const { product, settings, variant, thumbnail, animateOpen, onClose } = $props()
/** @type {string | null} */
let decodedPhoto = $state(null)

/** @param {Event & { currentTarget: HTMLImageElement }} event */
async function showPhoto(event) {
  const image = event.currentTarget
  const src = variant.photo
  try {
    await image.decode()
    decodedPhoto = src
  } catch { /* Keep the thumbnail if the full photo fails. */ }
}
/** @type {() => import('lenis').default | null} */
const getLenis = getContext('lenis')
/** @type {HTMLDialogElement} */
let dialog
/** @type {HTMLDivElement} */
let content
let closing = $state(false)
let backdropPressed = false
const title = $derived(`${product.name} ${product.type}`)
/** @type {Animation | undefined} */
let animation

/** @param {boolean} enter */
function animate(enter) {
  const current = getComputedStyle(content)
  const start = { opacity: current.opacity, transform: current.transform }
  animation?.cancel()
  const hidden = { opacity: 0, transform: 'scale(0.96)' }
  const shown = { opacity: 1, transform: 'scale(1)' }
  animation = content.animate(enter ? [hidden, shown] : [start, hidden], {
    duration: enter ? 220 : 140,
    easing: getComputedStyle(dialog).getPropertyValue('--ease-out').trim(),
    fill: 'both',
  })
  return animation.finished
}

/** @param {boolean} [instant] */
async function close(instant = false) {
  if (instant || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dialog.close()
    return
  }
  if (closing) return
  closing = true
  try { await animate(false) } catch { return }
  dialog.close()
}

/** @param {Event} e */
function onCancel(e) {
  e.preventDefault()
  close(true)
}

onMount(() => {
  const lenis = getLenis()
  const resumeScroll = lenis && !lenis.isStopped
  const el = dialog
  lenis?.stop()
  el.showModal()
  if (animateOpen && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    animate(true).catch(() => {})
  }

  return () => {
    animation?.cancel()
    el.close()
    if (resumeScroll) lenis.start()
  }
})
</script>

<dialog bind:this={dialog} class="preview" class:is-closing={closing} class:animate-open={animateOpen} aria-labelledby="preview-title" data-lenis-prevent oncancel={onCancel} onclose={onClose}
  onpointerdown={(event) => backdropPressed = event.target === dialog}
  onpointerup={(event) => backdropPressed &&= event.target === dialog}
  onclick={(event) => {
    if (backdropPressed && event.target === dialog) close()
    backdropPressed = false
  }}
>
  <h2 id="preview-title" class="visually-hidden">{title}, varian {variant.name}</h2>
  <button class="preview__close" type="button" aria-label="Tutup preview varian" onclick={(event) => close(event.detail === 0)}>×</button>
  <div bind:this={content} class="preview__content">
    <div class="preview__photo" class:is-loaded={!!variant.photo && decodedPhoto === variant.photo}>
      <ProductPhoto src={thumbnail} alt={`${title}, varian ${variant.name}`} width={900} height={1200} eager />
      {#if variant.photo}
        <img class="preview__full" src={variant.photo} alt="" aria-hidden="true" width="900" height="1200" decoding="async" onload={showPhoto} />
      {/if}
    </div>
    <p class="preview__caption">{variant.name}{#if variant.sizes.length}, size {variant.sizes.join(', ')}{/if}</p>
    {#if variant.status === 'available'}
    <a class="preview__order" href={whatsappLink(settings.whatsapp, orderMessage(settings.wa_template, title, variant.name))} target="_blank" rel="noopener noreferrer" aria-label={`I want this! Tanya ${title} varian ${variant.name} di WhatsApp`}>
      <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M27.5 15.5a12 12 0 0 1-17.9 10.4L3 28l2-6.4a12 12 0 1 1 22.5-6.1Z" />
        <path d="M11 9c-4 4 7 15 11 10l-4-3-2 2-3-3 2-2-3-4Z" stroke-linejoin="round" />
      </svg>
      <span>I want this!</span>
    </a>
    {:else}
      <p class="preview__status" lang="en">{variant.status}</p>
    {/if}
  </div>
</dialog>

<style>
.preview__status { margin: 0; padding: 7px 14px; text-align: center; background: var(--bg); color: #8a532e; }
.preview__caption { margin: 0; max-width: 40ch; padding: 6px 14px; background: var(--bg); color: var(--ink); font: 18px/1.4 var(--serif); text-align: center; overflow-wrap: anywhere; }
.preview { position: fixed; inset: 0; width: 100%; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 64px 20px 20px; border: 0; background: transparent; color: var(--ink); overflow: auto; overscroll-behavior: contain; }
.preview[open] { display: grid; place-items: center; }
.preview::backdrop { background: color-mix(in srgb, var(--ink) 65%, transparent); backdrop-filter: blur(12px); opacity: 1; transition: opacity 220ms var(--ease-out); }
@starting-style { .preview.animate-open::backdrop { opacity: 0; } }
.preview.is-closing::backdrop { opacity: 0; transition-duration: 140ms; }
.preview__content { display: grid; justify-items: center; gap: 16px; max-width: 100%; }
.preview__photo { position: relative; width: min(900px, (100dvh - 220px) * 0.75, 90vh * 0.75); max-width: 100%; aspect-ratio: 3 / 4; }
.preview__photo > :global(:is(img, .photo-pending)) { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; }
.preview__full { opacity: 0; transition: opacity 160ms ease-out; }
.is-loaded > .preview__full { opacity: 1; }
.preview__close { position: absolute; right: 16px; top: 12px; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; font-size: 36px; line-height: 1; background: var(--bg); color: var(--ink); border-radius: 50%; }
.preview__order { display: flex; align-items: center; gap: 12px; min-height: 52px; }
.preview__order svg { color: var(--wa); }
.preview__order span { position: relative; padding: 8px 16px; background: var(--bg); color: var(--ink); border-radius: 18px; }
.preview__order span::before { content: ''; position: absolute; left: -5px; top: 50%; width: 12px; height: 12px; transform: rotate(45deg); background: var(--bg); }
a, button { transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
.preview__close:focus-visible { outline-offset: -4px; }
.preview__order:focus-visible { outline-color: var(--bg); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { a, button, .preview::backdrop, .preview__full { transition: none; } }
@media (prefers-reduced-transparency: reduce) { .preview::backdrop { background: var(--ink); backdrop-filter: none; } }
</style>

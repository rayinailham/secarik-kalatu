<script>
import { getContext, onMount } from 'svelte'

/** @type {{ title: string, photos: string[], dimensions?: { width?: number, height?: number }[], initialIndex?: number, animateOpen?: boolean, onIndexChange?: (index: number) => void, onClose: () => void }} */
const {
  title,
  photos,
  dimensions = [],
  initialIndex = 0,
  animateOpen = false,
  onIndexChange,
  onClose,
} = $props()

/** @type {() => import('lenis').default | null} */
const getLenis = getContext('lenis')
/** @type {HTMLDialogElement} */
let dialog
/** @type {HTMLDivElement} */
let content
let currentIndex = $state(0)
let closing = $state(false)
let backdropPressed = false
/** @type {Animation | undefined} */
let animation

const validPhotos = $derived(photos.map((src, index) => ({ src, sourceIndex: index, dim: dimensions[index] ?? {} })).filter((item) => Boolean(item.src)))
const activeItem = $derived(validPhotos[currentIndex] ?? validPhotos[0] ?? null)

$effect(() => {
  currentIndex = Math.max(0, validPhotos.findIndex((item) => item.sourceIndex === initialIndex))
})

/** @param {number} direction */
function move(direction) {
  if (validPhotos.length <= 1) return
  currentIndex = (currentIndex + direction + validPhotos.length) % validPhotos.length
  onIndexChange?.(validPhotos[currentIndex].sourceIndex)
}

/** @param {KeyboardEvent} event */
function onKeyDown(event) {
  if (validPhotos.length <= 1) return
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    move(-1)
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    move(1)
  }
}

/** @param {boolean} enter */
function animate(enter) {
  const current = getComputedStyle(content)
  const start = { opacity: current.opacity, transform: current.transform }
  animation?.cancel()
  const hidden = { opacity: 0, transform: 'scale(0.96)' }
  const shown = { opacity: 1, transform: 'scale(1)' }
  animation = content.animate(enter ? [hidden, shown] : [start, hidden], {
    duration: enter ? 200 : 140,
    easing: getComputedStyle(dialog).getPropertyValue('--ease-out').trim() || 'cubic-bezier(0.23, 1, 0.32, 1)',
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

/** @param {Event} event */
function onCancel(event) {
  event.preventDefault()
  close(true)
}

onMount(() => {
  const lenis = getLenis?.()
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

<dialog
  bind:this={dialog}
  class="gallery-modal"
  class:is-closing={closing}
  class:animate-open={animateOpen}
  aria-labelledby="gallery-preview-title"
  data-lenis-prevent
  oncancel={onCancel}
  onclose={onClose}
  onkeydown={onKeyDown}
  onpointerdown={(event) => backdropPressed = event.target === dialog}
  onpointerup={(event) => backdropPressed &&= event.target === dialog}
  onclick={(event) => {
    if (backdropPressed && event.target === dialog) close()
    backdropPressed = false
  }}
>
  <h2 id="gallery-preview-title" class="visually-hidden">
    {title}, foto {currentIndex + 1} dari {validPhotos.length}
  </h2>

  <button
    class="gallery-modal__close"
    type="button"
    aria-label="Tutup preview foto"
    onclick={(event) => close(event.detail === 0)}
  >×</button>

  <div bind:this={content} class="gallery-modal__content">
    <div class="gallery-modal__stage">
      {#if validPhotos.length > 1}
        <button
          type="button"
          class="gallery-modal__arrow gallery-modal__arrow--prev"
          aria-label="Foto sebelumnya"
          onclick={() => move(-1)}
        >‹</button>
      {/if}

      {#if activeItem}
        <div class="gallery-modal__frame">
          <img
            src={activeItem.src}
            alt={`${title}, foto ${currentIndex + 1}`}
            width={activeItem.dim.width}
            height={activeItem.dim.height}
            decoding="async"
          />
        </div>
      {/if}

      {#if validPhotos.length > 1}
        <button
          type="button"
          class="gallery-modal__arrow gallery-modal__arrow--next"
          aria-label="Foto berikutnya"
          onclick={() => move(1)}
        >›</button>
        <p class="gallery-modal__counter" aria-live="polite">{currentIndex + 1} / {validPhotos.length}</p>
      {/if}
    </div>
  </div>
</dialog>

<style>
.gallery-modal {
  position: fixed;
  inset: 0;
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 64px 20px 20px;
  border: 0;
  background: transparent;
  color: var(--ink);
  overflow: auto;
  overscroll-behavior: contain;
}
.gallery-modal[open] {
  display: grid;
  place-items: center;
}
.gallery-modal::backdrop {
  background: color-mix(in srgb, var(--ink) 65%, transparent);
  backdrop-filter: blur(12px);
  opacity: 1;
  transition: opacity 200ms var(--ease-out);
}
@starting-style {
  .gallery-modal.animate-open::backdrop {
    opacity: 0;
  }
}
.gallery-modal.is-closing::backdrop {
  opacity: 0;
  transition-duration: 140ms;
}

.gallery-modal__close {
  position: fixed;
  right: 16px;
  top: 12px;
  z-index: 2;
  width: 44px;
  height: 44px;
  padding: 0;
  display: grid;
  place-items: center;
  font-size: 36px;
  line-height: 1;
  background: var(--bg);
  color: var(--ink);
  border-radius: 50%;
}
.gallery-modal__close:focus-visible {
  outline-offset: -4px;
}

.gallery-modal__content {
  display: grid;
  justify-items: center;
  gap: 14px;
  max-width: 100%;
}

.gallery-modal__stage {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  max-width: 100%;
}

.gallery-modal__frame {
  grid-column: 2;
  grid-row: 1;
  display: grid;
  place-items: center;
  max-width: 100%;
}

.gallery-modal__frame img {
  display: block;
  width: auto;
  height: auto;
  max-width: min(1100px, calc(100vw - 144px));
  max-height: calc(100dvh - 140px);
  object-fit: contain;
  background: var(--bg-soft);
}

.gallery-modal__arrow {
  width: 44px;
  height: 44px;
  padding: 0;
  display: grid;
  place-items: center;
  font-size: 36px;
  line-height: 1;
  background: var(--bg);
  color: var(--ink);
  border-radius: 50%;
}
.gallery-modal__arrow--prev {
  grid-column: 1;
  grid-row: 1;
}
.gallery-modal__arrow--next {
  grid-column: 3;
  grid-row: 1;
}
.gallery-modal__arrow:focus-visible {
  outline-color: var(--bg);
}

.gallery-modal__counter {
  grid-column: 2;
  grid-row: 2;
  justify-self: center;
  margin: 0;
  padding: 5px 14px;
  background: var(--bg);
  color: var(--ink);
  font-size: 16px;
  line-height: 1.3;
  letter-spacing: 0.02em;
}

button {
  transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  button:hover {
    opacity: 0.9;
  }
}

@media (max-width: 640px) {
  .gallery-modal {
    padding: 60px 12px 16px;
  }
  .gallery-modal__stage {
    grid-template-columns: 44px minmax(0, 1fr) 44px;
  }
  .gallery-modal__frame {
    grid-column: 1 / -1;
  }
  .gallery-modal__frame img {
    max-width: calc(100vw - 24px);
    max-height: calc(100dvh - 190px);
  }
  .gallery-modal__arrow {
    grid-row: 2;
  }
  .gallery-modal__arrow--prev {
    grid-column: 1;
  }
  .gallery-modal__arrow--next {
    grid-column: 3;
  }
}

@media (prefers-reduced-motion: reduce) {
  button,
  .gallery-modal::backdrop {
    transition: none;
  }
}
@media (prefers-reduced-transparency: reduce) {
  .gallery-modal::backdrop {
    background: var(--ink);
    backdrop-filter: none;
  }
}
</style>

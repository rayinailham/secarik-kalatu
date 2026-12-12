<script>
import { onMount } from 'svelte'

/** @type {{ lenis: import('lenis').default | null }} */
const { lenis } = $props()

/** @type {HTMLDivElement} */
let trackRef
/** @type {HTMLDivElement} */
let thumbRef

let visible = $state(false)
let active = $state(false) // hovered or dragging
let dragging = $state(false)
let atTop = $state(true) // hidden at the very top: nothing to show yet, and it must not hover-light over the hero

let scrollY = 0
let limit = 1
let viewport = 1
let trackH = 1
let thumbH = 24

let hideTimer = 0
const showTransiently = () => {
  visible = true
  clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => {
    if (!active && !dragging) visible = false
  }, 1100)
}

const measure = () => {
  viewport = window.innerHeight
  limit = Math.max(1, document.documentElement.scrollHeight - viewport)
  trackH = trackRef?.clientHeight || viewport
  // thumb height proportional to viewport / total, clamped
  const ratio = Math.min(1, viewport / (limit + viewport))
  thumbH = Math.max(36, Math.round(trackH * ratio))
}

const apply = () => {
  if (!thumbRef) return
  const max = trackH - thumbH
  const t = limit > 0 ? scrollY / limit : 0
  const y = Math.max(0, Math.min(max, t * max))
  atTop = scrollY < 2
  thumbRef.style.transform = `translate3d(0, ${y}px, 0)`
  thumbRef.style.height = `${thumbH}px`
}

/** @param {import('lenis').default} e */
const onLenisScroll = (e) => {
  scrollY = e?.scroll ?? window.scrollY
  apply()
  showTransiently()
}

// fallback for native scroll (e.g. while Lenis not yet initialized)
const onWindowScroll = () => {
  if (lenis) return
  scrollY = window.scrollY
  apply()
  showTransiently()
}

const onResize = () => {
  measure()
  apply()
}

$effect(() => {
  if (!lenis) return
  measure()
  scrollY = lenis.scroll || window.scrollY
  apply()
  return lenis.on('scroll', onLenisScroll)
})

// ---------- interaction ----------
/** @param {number} p */
const scrollToProgress = (p) => {
  const target = Math.max(0, Math.min(limit, p * limit))
  const l = lenis
  const immediate = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (l) l.scrollTo(target, { immediate, duration: 0.6 })
  else window.scrollTo({ top: target, behavior: immediate ? 'instant' : 'smooth' })
}

/** @param {MouseEvent} e */
const onTrackClick = (e) => {
  if (e.target === thumbRef) return
  const rect = trackRef.getBoundingClientRect()
  const y = e.clientY - rect.top - thumbH / 2
  const max = trackH - thumbH
  if (max <= 0) return
  const p = Math.max(0, Math.min(1, y / max))
  scrollToProgress(p)
}

let dragOffset = 0
/** @param {PointerEvent} e */
const onThumbDown = (e) => {
  if (!e.isPrimary || e.button !== 0) return
  e.preventDefault()
  dragging = true
  active = true
  visible = true
  const rect = thumbRef.getBoundingClientRect()
  dragOffset = e.clientY - rect.top
  window.addEventListener('pointermove', onDragMove)
  window.addEventListener('pointerup', onDragUp, { once: true })
  window.addEventListener('pointercancel', onDragUp, { once: true })
  document.body.style.userSelect = 'none'
}

/** @param {PointerEvent} e */
const onDragMove = (e) => {
  const rect = trackRef.getBoundingClientRect()
  const y = e.clientY - rect.top - dragOffset
  const max = trackH - thumbH
  if (max <= 0) return
  const p = Math.max(0, Math.min(1, y / max))
  // immediate jump while dragging for tactile feel
  const target = p * limit
  const l = lenis
  if (l) l.scrollTo(target, { immediate: true })
  else window.scrollTo(0, target)
}

const onDragUp = () => {
  dragging = false
  document.body.style.userSelect = ''
  window.removeEventListener('pointermove', onDragMove)
  window.removeEventListener('pointerup', onDragUp)
  window.removeEventListener('pointercancel', onDragUp)
  if (!active) {
    clearTimeout(hideTimer)
    hideTimer = window.setTimeout(() => (visible = false), 800)
  }
}

const onEnter = () => {
  active = true
  visible = true
  clearTimeout(hideTimer)
}
const onLeave = () => {
  active = false
  if (!dragging) {
    clearTimeout(hideTimer)
    hideTimer = window.setTimeout(() => (visible = false), 600)
  }
}

onMount(() => {
  const track = trackRef
  const thumb = thumbRef
  track.addEventListener('click', onTrackClick)
  for (const element of [track, thumb]) {
    element.addEventListener('mouseenter', onEnter)
    element.addEventListener('mouseleave', onLeave)
  }
  thumb.addEventListener('pointerdown', onThumbDown)
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  window.addEventListener('resize', onResize)

  const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onResize)
  observer?.observe(document.documentElement)
  const raf = requestAnimationFrame(onResize)

  return () => {
    if (dragging) onDragUp()
    cancelAnimationFrame(raf)
    clearTimeout(hideTimer)
    track.removeEventListener('click', onTrackClick)
    for (const element of [track, thumb]) {
      element.removeEventListener('mouseenter', onEnter)
      element.removeEventListener('mouseleave', onLeave)
    }
    thumb.removeEventListener('pointerdown', onThumbDown)
    window.removeEventListener('scroll', onWindowScroll)
    window.removeEventListener('resize', onResize)
    observer?.disconnect()
  }
})
</script>

<div
  class="scrollbar"
  class:is-visible={dragging || (!atTop && (visible || active))}
  class:is-active={dragging || (!atTop && active)}
  aria-hidden="true"
>
  <div
    bind:this={trackRef}
    class="scrollbar__track"
  >
    <div
      bind:this={thumbRef}
      class="scrollbar__thumb"
    ></div>
  </div>
</div>

<style>
.scrollbar {
  position: fixed;
  top: 18px;
  bottom: 18px;
  right: 14px;
  width: 14px;
  z-index: 90;
  pointer-events: none;
  opacity: 0;
  transition: opacity 380ms var(--ease, cubic-bezier(0.16, 1, 0.3, 1));
}
.scrollbar.is-visible {
  opacity: 1;
  pointer-events: auto;
}

.scrollbar__track {
  position: relative;
  height: 100%;
  width: 100%;
  display: flex;
  justify-content: center;
  cursor: pointer;
}
/* thin invisible rail centered in the hover zone */
.scrollbar__track::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: 50%;
  width: 1px;
  background: var(--line, #e8e6e1);
  transform: translateX(-50%);
  opacity: 0;
  transition: opacity 280ms var(--ease, ease), width 280ms var(--ease, ease);
}
.scrollbar.is-active .scrollbar__track::before {
  opacity: 1;
  width: 2px;
}

.scrollbar__thumb {
  position: absolute;
  top: 0;
  left: 50%;
  width: 2px;
  height: 36px;
  border-radius: 999px;
  background: var(--ink, #1a1a1a);
  transform: translate3d(-50%, 0, 0);
  margin-left: 0;
  /* center via translateX in transform path */
  translate: -50% 0;
  will-change: transform, height, width;
  transition:
    width 220ms var(--ease, ease),
    background-color 220ms var(--ease, ease),
    opacity 220ms var(--ease, ease);
  opacity: 0.55;
}
.scrollbar.is-visible .scrollbar__thumb {
  opacity: 0.85;
}
.scrollbar.is-active .scrollbar__thumb {
  width: 4px;
  opacity: 1;
}
.scrollbar__thumb::after {
  content: '';
  position: absolute;
  inset: 0 -5px;
}

@media (pointer: coarse) {
  .scrollbar.is-visible {
    right: 8px;
    width: 10px;
    pointer-events: none;
  }
  .scrollbar__thumb {
    width: 2px;
  }
}

@media (pointer: coarse), (hover: none) {
  .scrollbar { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .scrollbar,
  .scrollbar__track::before,
  .scrollbar__thumb {
    transition: none;
  }
}
</style>

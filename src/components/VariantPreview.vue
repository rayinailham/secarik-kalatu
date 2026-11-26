<script setup>
import ProductPhoto from './ProductPhoto.vue'
import { computed, inject, onBeforeUnmount, onMounted, ref } from 'vue'
import { waVariantLink } from '../data/contact'

const props = defineProps({
  product: { type: Object, required: true },
  variant: { type: Object, required: true },
})
const emit = defineEmits(['close'])
const lenis = inject('lenis')
const dialog = ref(null)
const content = ref(null)
const closing = ref(false)
const title = computed(() => `${props.product.name} ${props.product.type}`)
let animation
let resumeScroll = false

function animate(enter) {
  const current = getComputedStyle(content.value)
  const start = { opacity: current.opacity, transform: current.transform }
  animation?.cancel()
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hidden = reduced ? { opacity: 0 } : { opacity: 0, transform: 'scale(0.96)' }
  const shown = reduced ? { opacity: 1 } : { opacity: 1, transform: 'scale(1)' }
  animation = content.value.animate(enter ? [hidden, shown] : [start, hidden], {
    duration: enter ? 240 : 160,
    easing: getComputedStyle(dialog.value).getPropertyValue('--ease-out').trim(),
    fill: 'both',
  })
  return animation.finished
}

async function close() {
  if (closing.value) return
  closing.value = true
  try { await animate(false) } catch { return }
  dialog.value?.close()
}

onMounted(() => {
  resumeScroll = !!lenis?.value && !lenis.value.isStopped
  lenis?.value?.stop()
  dialog.value.showModal()
  animate(true).catch(() => {})
})

onBeforeUnmount(() => {
  animation?.cancel()
  dialog.value?.close()
  if (resumeScroll) lenis?.value?.start()
})
</script>

<template>
  <dialog ref="dialog" class="preview" :class="{ 'is-closing': closing }" aria-labelledby="preview-title" data-lenis-prevent @cancel.prevent="close" @close="emit('close')" @click="($event.target === dialog) && close()">
    <h2 id="preview-title" class="visually-hidden">{{ title }}, varian {{ variant.name }}</h2>
    <button class="preview__close" type="button" aria-label="Tutup preview varian" autofocus @click="close">×</button>
    <div ref="content" class="preview__content">
      <ProductPhoto :src="variant.photo" :alt="`${title}, varian ${variant.name}`" width="900" height="1200" eager />
      <a class="preview__order" :href="waVariantLink(title, variant.name)" target="_blank" rel="noopener noreferrer" :aria-label="`I want this! Tanya ${title} varian ${variant.name} di WhatsApp`">
        <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M27.5 15.5a12 12 0 0 1-17.9 10.4L3 28l2-6.4a12 12 0 1 1 22.5-6.1Z" />
          <path d="M11 9c-4 4 7 15 11 10l-4-3-2 2-3-3 2-2-3-4Z" stroke-linejoin="round" />
        </svg>
        <span>I want this!</span>
      </a>
    </div>
  </dialog>
</template>

<style scoped>
.preview { position: fixed; inset: 0; width: 100%; max-width: none; height: 100dvh; max-height: none; margin: 0; padding: 64px 20px 20px; border: 0; background: transparent; color: var(--ink); overflow: auto; overscroll-behavior: contain; }
.preview[open] { display: grid; place-items: center; }
.preview::backdrop { background: color-mix(in srgb, var(--ink) 65%, transparent); backdrop-filter: blur(12px); opacity: 1; transition: opacity 240ms var(--ease-out); }
@starting-style { .preview::backdrop { opacity: 0; } }
.preview.is-closing::backdrop { opacity: 0; transition-duration: 160ms; }
.preview__content { display: grid; justify-items: center; gap: 16px; max-width: 100%; }
.preview__content > :is(img, .photo-pending) { width: auto; height: auto; max-width: 100%; max-height: min(90vh, calc(100dvh - 160px)); object-fit: contain; }
.preview__content > .photo-pending { width: min(72vw, 420px); }
.preview__close { position: absolute; right: 16px; top: 12px; width: 44px; height: 44px; padding: 0; display: grid; place-items: center; font-size: 36px; line-height: 1; background: var(--bg); color: var(--ink); border-radius: 50%; }
.preview__order { display: flex; align-items: center; gap: 12px; min-height: 52px; }
.preview__order svg { color: var(--wa); }
.preview__order span { position: relative; padding: 8px 16px; background: var(--bg); color: var(--ink); border-radius: 18px; }
.preview__order span::before { content: ''; position: absolute; left: -5px; top: 50%; width: 12px; height: 12px; transform: rotate(45deg); background: var(--bg); }
a, button { transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
a:focus-visible, button:focus-visible { outline: 2px solid var(--bg); outline-offset: 4px; }
button:focus-visible { outline-color: var(--ink); }
a:active, button:active { transform: scale(0.97); }
@media (hover: hover) and (pointer: fine) { a:hover, button:hover { opacity: 0.9; } }
@media (prefers-reduced-motion: reduce) { a, button { transition: none; } a:active, button:active { transform: none; } }
@media (prefers-reduced-transparency: reduce) { .preview::backdrop { background: var(--ink); backdrop-filter: none; } }
</style>

<script setup>
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import { useLenis } from './composables/useLenis'
import { useHashRoute } from './composables/useHashRoute'
import { getProduct } from './data/products'
import IntroSection from './components/IntroSection.vue'
import HeroSection from './components/HeroSection.vue'
import ProductsHighlight from './components/ProductsHighlight.vue'
import CatalogGrid from './components/CatalogGrid.vue'
import FaqAccordion from './components/FaqAccordion.vue'
import SiteFooter from './components/SiteFooter.vue'
import CustomScrollbar from './components/CustomScrollbar.vue'

const { lenis } = useLenis()
provide('lenis', lenis)
const { slug } = useHashRoute()
const product = computed(() => getProduct(slug.value))
const showIntro = !window.location.hash.startsWith('#/p/')
const hasNavigated = ref(false)
const ProductDetail = defineAsyncComponent(() => import('./components/ProductDetail.vue'))
// A direct product visit skips the intro; the hero must also be ready on return.
if (!showIntro) window.__introDone = window.__introBleed = true
async function syncScroll() {
  await nextTick()
  lenis.value?.resize()
  const target = !product.value && window.location.hash === '#catalog'
    ? document.getElementById('catalog') : null
  if (lenis.value) lenis.value.scrollTo(target || 0, { immediate: true, force: true })
  else if (target) target.scrollIntoView({ behavior: 'instant' })
  else window.scrollTo({ top: 0, behavior: 'instant' })
  if (target) document.getElementById('catalog-heading')?.focus({ preventScroll: true })
}

watch(slug, () => {
  hasNavigated.value = true
  syncScroll()
})
onMounted(() => {
  if (!window.__introDone) window.addEventListener('intro-done', syncScroll, { once: true })
  syncScroll()
})
onBeforeUnmount(() => {
  window.removeEventListener('intro-done', syncScroll)
})
</script>

<template>
  <IntroSection v-if="showIntro" />
  <main class="page">
    <ProductDetail v-if="product" :key="slug" :slug="slug" :animate-gallery="hasNavigated" />
    <template v-else>
      <HeroSection />
      <ProductsHighlight />
      <CatalogGrid />
      <FaqAccordion />
    </template>
  </main>
  <SiteFooter />
  <CustomScrollbar :lenis="lenis" />
</template>

<style scoped>
.page {
  min-height: 100dvh;
  background: var(--bg);
  color: var(--ink);
}
</style>

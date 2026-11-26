<script setup>
// Product/variant photo, or a neutral "foto menyusul" tile while the designer's photos are
// pending — never a photo of a different product.
defineProps({
  src: { type: String, default: null },
  alt: { type: String, required: true },
  width: { type: [Number, String], default: 600 },
  height: { type: [Number, String], default: 800 },
  eager: Boolean,
})
</script>

<template>
  <img
    v-if="src"
    :src="src"
    :alt="alt"
    :width="width"
    :height="height"
    :loading="eager ? 'eager' : 'lazy'"
    decoding="async"
  />
  <span v-else class="photo-pending" role="img" :aria-label="`${alt}, foto menyusul`">
    <span aria-hidden="true">foto menyusul</span>
  </span>
</template>

<style scoped>
.photo-pending {
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  aspect-ratio: 3 / 4;
  background: var(--bg-soft);
  color: var(--ink-soft);
  font-style: italic;
  font-size: 15px;
}
</style>

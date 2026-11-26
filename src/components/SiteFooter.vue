<script setup>
import SocialLinks from './SocialLinks.vue'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="footer shell">
    <p class="footer__motto">slow-made | upcycled | less-waste</p>
    <SocialLinks />
    <p class="footer__copy">© {{ year }} secarik.kalatu · Kabupaten Jombang, Jawa Timur</p>
  </footer>
</template>

<style scoped>
.footer { padding-block: clamp(48px, 7vw, 88px) 32px; text-align: center; }
.footer__motto { font-size: clamp(18px, 2.2vw, 24px); margin: 0 0 12px; }
.footer__copy { margin: 28px 0 0; font-size: 15px; color: var(--ink-soft); }
</style>

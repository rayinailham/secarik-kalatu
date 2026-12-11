<script>
import { page } from '$app/state'
</script>

<svelte:head>
  <title>{page.status} | secarik.kalatu</title>
</svelte:head>

<section class="page-error shell" aria-labelledby="error-heading">
  <h1 id="error-heading" tabindex="-1">{page.status === 404 ? 'Halaman tidak ditemukan' : 'Halaman gagal dimuat'}</h1>
  {#if page.status === 503}<p>Katalog sedang sulit dimuat. Coba lagi sebentar.</p>{/if}
  <a href={page.status === 503 ? page.url.pathname : '/#catalog'} data-sveltekit-reload={page.status === 503} data-sveltekit-keepfocus>{page.status === 503 ? 'Muat ulang' : '‹ Kembali ke katalog'}</a>
</section>

<style>
.page-error { display: grid; justify-items: center; align-content: center; gap: 24px; min-height: 70dvh; padding-block: 64px; text-align: center; }
h1 { margin: 0; }
a { display: inline-flex; min-height: 44px; align-items: center; padding-inline: 16px; border: 1px solid var(--ink); }
@media (hover: hover) and (pointer: fine) { a:hover { background: var(--bg-soft); } }
</style>

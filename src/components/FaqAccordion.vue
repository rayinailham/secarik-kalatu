<script setup>
import { EMAIL, LOCATION, WA_DISPLAY, waLink } from '../data/contact'
</script>

<template>
  <section class="faq shell" aria-labelledby="faq-heading">
    <h2 id="faq-heading" class="visually-hidden">FAQs</h2>
    <details>
      <summary><span aria-hidden="true">›</span> How To Order</summary>
      <div class="faq__content">
        <ol>
          <li>Telusuri produk kami melalui <a href="#catalog">katalog</a> yang tersedia di website ini.</li>
          <li>Klik atau ketuk pada varian yang KalaPeeps minati hingga muncul ikon WhatsApp. Klik ikon tersebut dan KalaPeeps akan langsung diarahkan ke WhatsApp Business Kalatu (<a :href="waLink()" target="_blank" rel="noopener noreferrer">+62 81223520579</a>).</li>
          <li>Setelah pesan diterima, MinKala akan bantu cek ketersediaan produk tersebut.</li>
          <li>Jika produk tersedia, KalaPeeps akan diminta mengirimkan alamat lengkap untuk pengecekan ongkos kirim.</li>
          <li>MinKala akan mengirimkan total pembayaran beserta jadwal pengiriman. Mohon lakukan pembayaran dalam waktu <strong>4 jam</strong> dan kirimkan bukti pembayaran kepada MinKala.</li>
          <li>Setelah pembayaran terkonfirmasi, produk akan disiapkan dan dikirim sesuai jadwal yang telah disepakati.</li>
          <li>Setelah paket diserahkan kepada ekspedisi, MinKala akan mengirimkan nomor resi agar KalaPeeps dapat memantau perjalanan paket.</li>
          <li>Mohon rekam video unboxing saat paket diterima sebagai dokumentasi kondisi produk.</li>
        </ol>
        <h3>Shipping Note</h3>
        <ul>
          <li>Produk dikirim dari Kabupaten Jombang, Jawa Timur, Indonesia</li>
          <li>Pengiriman dilakukan setiap hari Selasa dan Jumat. Jadwal pengiriman ditentukan berdasarkan urutan pemesanan.</li>
          <li>Reservasi produk berlaku selama 4 jam. Jika dalam rentang waktu tersebut KalaPeeps belum mengirimkan pembayaran, maka produk akan kembali kami munculkan pada katalog.</li>
        </ul>
      </div>
    </details>
    <details>
      <summary><span aria-hidden="true">›</span> Stock Availability</summary>
      <div class="faq__content">
        <p>Setiap produk dibuat dari kain sisa produksi yang jumlahnya terbatas dan tidak dapat diperoleh kembali. Oleh karena itu, setiap varian hanya tersedia dalam jumlah yang tertera di katalog dan tidak dapat kami restock.</p>
        <p>Saat ini, Kalatu juga sedang berada dalam masa peralihan. Belum ada produksi baru yang direncanakan dalam waktu dekat.</p>
      </div>
    </details>
    <details>
      <summary><span aria-hidden="true">›</span> Packaging</summary>
      <div class="faq__content">
        <p>Kami berupaya menggunakan kemasan yang dapat didaur ulang atau digunakan kembali untuk meminimalisasi sampah yang berakhir sebagai limbah pencemar lingkungan.</p>
        <p>Setiap produk akan dikemas menggunakan hang tag dari kertas daur ulang (<em lang="en">handmade recycled paper</em>), lalu honeycomb paper sebagai pengganti bubble wrap, tali katun, kardus sebagai pengganti kantong plastik, dan selotip kertas (<em lang="en">gummed tape</em>).</p>
        <p>Meskipun begitu, beberapa hal belum bisa kami hindari, contohnya penggunaan selotip transparan untuk menempelkan label alamat. Terima kasih atas pengertian KalaPeeps dalam upaya kecil kami menuju pengemasan yang lebih minim sampah.</p>
      </div>
    </details>
    <details>
      <summary><span aria-hidden="true">›</span> Contact Us</summary>
      <dl class="faq__content faq__contact">
        <div><dt>WhatsApp Business</dt><dd><a :href="waLink()" target="_blank" rel="noopener noreferrer">{{ WA_DISPLAY }}</a></dd></div>
        <div><dt>Email</dt><dd><a :href="`mailto:${EMAIL}`">{{ EMAIL }}</a></dd></div>
        <div><dt>Lokasi</dt><dd>{{ LOCATION }}</dd></div>
      </dl>
    </details>
  </section>
</template>

<style scoped>
.faq { padding-block: clamp(32px, 5vw, 64px); }
details { border-bottom: 1px solid var(--line); }
summary { display: flex; align-items: center; gap: 12px; padding-block: 14px; min-height: 56px; cursor: pointer; list-style: none; font-size: clamp(22px, 3vw, 28px); line-height: 1.3; }
summary::-webkit-details-marker { display: none; }
summary > span { display: inline-block; transition: transform 180ms var(--ease-out); }
details[open] > summary > span { transform: rotate(90deg); }
.faq__content { max-width: 76ch; padding: 0 0 24px 28px; font-size: clamp(18px, 2vw, 21px); }
p, ol, ul { margin: 0 0 20px; }
ol, ul { padding-left: 1.4em; }
li + li { margin-top: 12px; }
h3 { font-size: 24px; font-weight: 400; margin: 28px 0 16px; }
.faq__content > :last-child { margin-bottom: 0; }
a { display: inline-block; min-height: 44px; padding-block: 8px; text-decoration: underline; text-underline-offset: 4px; overflow-wrap: anywhere; transition: transform 160ms var(--ease-out), opacity 160ms var(--ease-out); }
summary:focus-visible, a:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
a:active { transform: scale(0.97); }
.faq__contact { margin: 0; }
.faq__contact > div + div { margin-top: 16px; }
dt { color: var(--ink-soft); }
dd { margin: 0; }
@media (hover: hover) and (pointer: fine) { a:hover { opacity: 0.9; } summary:hover { text-decoration: underline; text-underline-offset: 5px; } }
@media (prefers-reduced-motion: no-preference) {
  @supports (interpolate-size: allow-keywords) and selector(details::details-content) {
    .faq { interpolate-size: allow-keywords; }
    details::details-content {
      block-size: 0;
      overflow: clip;
      transition: block-size 200ms var(--ease-out), content-visibility 200ms allow-discrete;
    }
    details[open]::details-content { block-size: auto; transition-duration: 280ms; }
  }
}
@media (prefers-reduced-motion: reduce) { a, summary > span { transition: none; } a:active { transform: none; } }
</style>

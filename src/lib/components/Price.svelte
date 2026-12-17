<script>
// Price with an optional struck-through old price ("harga coret"); the old one only shows next to a current price.
/** @type {{ now: string, old?: string | null }} */
const { now, old } = $props()
</script>

{#if old}<s class="price-old"><span class="visually-hidden">Harga sebelumnya </span>{old}</s> <span class="visually-hidden">Harga sekarang </span>{/if}{now}

<style>
.price-old { margin-inline-end: 0.2em; color: var(--ink-soft); text-decoration-thickness: 1px; }
</style>

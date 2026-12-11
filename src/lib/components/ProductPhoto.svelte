<script>
// Product/variant photo, or a neutral "foto menyusul" tile while the designer's photos are
// pending — never a photo of a different product.
/** @type {{ src?: string | null, alt: string, width?: number, height?: number, eager?: boolean }} */
const { src = null, alt, width = 600, height = 800, eager = false } = $props()
/** @type {string | null} */
let failed = $state(null)
</script>

{#if src && src !== failed}
  <img
    src={src}
    alt={alt}
    width={width}
    height={height}
    loading={eager ? 'eager' : 'lazy'}
    decoding="async"
    onerror={() => failed = src}
  />
{:else}
  <span class="photo-pending" role="img" aria-label={alt ? `${alt}, foto menyusul` : 'Foto menyusul'}>
    <span aria-hidden="true">foto menyusul</span>
  </span>
{/if}

<style>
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
  padding-inline: 8px;
  text-align: center;
  text-wrap: balance;
}
</style>

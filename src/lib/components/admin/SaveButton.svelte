<script>
/** @type {{ pending?: boolean, label?: string, danger?: boolean }} */
const { pending = false, label = 'Simpan', danger = false } = $props()
</script>

<button class="admin-button" class:primary={!danger} class:danger type="submit" disabled={pending}>
  {label}{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}
</button>

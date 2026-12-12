<script>
import SaveButton from './SaveButton.svelte'

/** @type {{ pending: boolean, dirty: boolean, oncancel: () => void, message?: string }} */
const { pending, dirty, oncancel, message } = $props()
</script>

{#if dirty || pending}
  <div class="admin-save floating">
    <span class:field-error={Boolean(message)}>{message ?? 'Perubahan belum disimpan'}</span>
    <div class="admin-actions">
      <button type="button" class="admin-button" disabled={pending} onclick={oncancel}>Batal</button>
      <SaveButton {pending} />
    </div>
  </div>
{:else}
  <noscript><button class="admin-button primary" type="submit">Simpan</button></noscript>
{/if}

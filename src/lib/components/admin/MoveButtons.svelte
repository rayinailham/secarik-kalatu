<script>
import AdminForm from './AdminForm.svelte'
/** @type {{ action: string, id: string, title: string, index: number, count: number, form?: import('./context').Feedback | null, sideways?: boolean }} */
const { action, id, title, index, count, form, sideways = false } = $props()
</script>

<AdminForm {action} source={`move-${id}`} {form}>
  {#snippet children(pending)}
    <input type="hidden" name="id" value={id} />
    <div class="admin-actions">
      <button class="admin-button" type="submit" name="direction" value="up" aria-label={sideways ? `Geser ${title} ke depan` : `Naikkan ${title}`} disabled={pending || index === 0}><span class="admin-symbol" aria-hidden="true">{sideways ? '‹' : '↑'}</span></button>
      <button class="admin-button" type="submit" name="direction" value="down" aria-label={sideways ? `Geser ${title} ke belakang` : `Turunkan ${title}`} disabled={pending || index === count - 1}><span class="admin-symbol" aria-hidden="true">{sideways ? '›' : '↓'}</span></button>
      {#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}
    </div>
  {/snippet}
</AdminForm>

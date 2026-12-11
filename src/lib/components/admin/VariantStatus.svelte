<script>
import AdminForm from './AdminForm.svelte'
/** @type {{ id: string, name: string, status: string, form?: import('./context').Feedback | null }} */
const { id, name, status, form } = $props()
const statuses = { available: 'Tersedia', booked: 'Dibooking', sold: 'Terjual' }
/** @type {string | undefined} */
let selected = $state()
</script>

<AdminForm action="?/variantStatus" source={`status-${id}`} {form} optimistic={(data) => {
  selected = String(data.get('status'))
  return () => selected = undefined
}}>
  {#snippet children(pending)}
    <input type="hidden" name="id" value={id} />
    <div class="admin-segments" role="group" aria-label={`Status ${name}`}>
      {#each Object.entries(statuses) as [key, label] (key)}
        <button type="submit" class="admin-button" name="status" value={key} aria-pressed={(selected ?? status) === key} disabled={pending}>
          {label}{#if pending && selected === key}<span class="admin-spinner" aria-hidden="true"></span>{/if}
        </button>
      {/each}
    </div>
  {/snippet}
</AdminForm>

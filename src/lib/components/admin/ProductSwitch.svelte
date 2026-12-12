<script>
import AdminForm from './AdminForm.svelte'
/** @type {{ id: string, name: string, field: 'published' | 'highlight', value: boolean, form?: import('./context').Feedback | null }} */
const { id, name, field, value, form } = $props()
const label = $derived(field === 'published' ? 'Tampil' : 'Sorotan')
/** @type {boolean | undefined} */
let optimistic = $state()
</script>

<AdminForm action="?/toggle" source={`${field}-${id}`} {form} optimistic={(data) => {
  optimistic = data.get('value') === 'true'
  return () => optimistic = undefined
}}>
  {#snippet children(pending)}
    <input type="hidden" name="id" value={id} />
    <input type="hidden" name="field" value={field} />
    <input type="hidden" name="value" value={String(!value)} />
    <button class="admin-switch" role="switch" type="submit" aria-label={`${label} ${name}`} aria-checked={optimistic ?? value} disabled={pending}></button>
  {/snippet}
</AdminForm>

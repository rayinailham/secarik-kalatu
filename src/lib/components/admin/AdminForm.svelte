<script>
// A one-shot admin form (log in, delete): pending state, optional confirm, server feedback.
import { enhance } from '$app/forms'
import { tick } from 'svelte'
import { useAdmin } from './context'

/** @typedef {import('./context').Feedback} Feedback */
/** @type {{ action?: string, source: string, form?: Feedback | null, children: import('svelte').Snippet<[boolean, string | undefined, string | undefined]>, confirm?: string, saved?: boolean }} */
const { action, source, form, children, confirm, saved = true } = $props()
const admin = useAdmin()
let pending = $state(false)
const feedback = $derived(form?.source === source ? form : null)
const feedbackId = $props.id()
</script>

<form
  method="POST"
  {action}
  class="admin-form"
  aria-busy={pending}
  use:enhance={({ cancel, formElement, formData }) => {
    if (pending || (confirm && !window.confirm(confirm))) {
      cancel()
      return
    }
    if (confirm) formData.set('confirmed', 'true')
    pending = true
    return async ({ result, update }) => {
      try {
        if (saved && result.type === 'success') admin.saved()
        await update()
        if (result.type === 'failure' && 'field' in (result.data ?? {})) {
          pending = false
          await tick()
          const invalid = formElement.elements.namedItem(String(result.data?.field))
          if (invalid instanceof HTMLElement) invalid.focus()
        }
      } finally {
        pending = false
      }
    }
  }}
>
  <input type="hidden" name="source" value={source} />
  <fieldset disabled={pending}>
    {@render children(pending, feedback?.field, feedback?.message ? feedbackId : undefined)}
  </fieldset>
  {#if feedback?.message}<p class="field-error" id={feedbackId} role="alert">{feedback.message}</p>{/if}
</form>

<style>
fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
</style>

<script>
import { enhance } from '$app/forms'
import { onDestroy, tick } from 'svelte'
import { useAdmin } from './context'

/** @typedef {import('./context').Feedback} Feedback */
/** @type {{ action?: string, source: string, form?: Feedback | null, children: import('svelte').Snippet<[boolean, string | undefined, string | undefined]>, track?: boolean, confirm?: string, reset?: boolean, saved?: boolean, optimistic?: (data: FormData) => () => void }} */
const { action, source, form, children, track = false, confirm, reset = false, saved = true, optimistic } = $props()
const admin = useAdmin()
let pending = $state(false)
/** @type {HTMLFormElement} */
let element
const feedback = $derived(form?.source === source ? form : null)
const feedbackId = $props.id()

onDestroy(() => { if (element) admin.dirty(element, false) })
</script>

<form
  bind:this={element}
  method="POST"
  {action}
  class="admin-form"
  aria-busy={pending}
  oninput={() => { if (track) admin.dirty(element, true) }}
  use:enhance={({ cancel, formElement, formData }) => {
    if (pending || (confirm && !window.confirm(confirm))) {
      cancel()
      return
    }
    if (confirm) formData.set('confirmed', 'true')
    const finish = optimistic?.(formData)
    pending = true
    return async ({ result, update }) => {
      try {
        if (result.type === 'success' || result.type === 'redirect') {
          admin.dirty(formElement, false)
          if (saved && result.type === 'success') admin.saved()
        }
        await update({ reset })
        if (result.type === 'failure' && 'field' in (result.data ?? {})) {
          pending = false
          await tick()
          const invalid = formElement.elements.namedItem(String(result.data?.field))
          if (invalid instanceof HTMLElement) invalid.focus()
        }
      } finally {
        finish?.()
        pending = false
      }
    }
  }}
>
  <input type="hidden" name="source" value={source} />
  <fieldset disabled={pending}>
    {@render children(pending, feedback?.field, feedback?.message ? feedbackId : undefined)}
  </fieldset>
  {#if feedback?.message}
    <p class="field-error" id={feedbackId} role="alert">{feedback.message}</p>
  {:else if feedback?.saved}
    <noscript><p role="status">Tersimpan — tampil di web dalam ±1 menit</p></noscript>
  {/if}
</form>

<style>
fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
</style>

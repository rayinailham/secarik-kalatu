<script>
import { enhance } from '$app/forms'
import { onDestroy, onMount, tick } from 'svelte'
import { useAdmin } from './context'

/** @typedef {import('./context').Feedback} Feedback */
/** @type {{ action?: string, id?: string, errorId?: string, onedit?: (element: HTMLFormElement) => void, source: string, form?: Feedback | null, children: import('svelte').Snippet<[boolean, string | undefined, string | undefined, boolean]>, track?: boolean, pending?: boolean, confirm?: string, reset?: boolean, saved?: boolean, optimistic?: (data: FormData) => () => void, before?: (data: FormData) => Promise<void> }} */
let { action, id, errorId, onedit, source, form, children, track = false, pending = $bindable(false), confirm, reset = false, saved = true, optimistic, before } = $props()
const admin = useAdmin()
let dirty = $state(false)
/** @type {HTMLFormElement} */
let element
/** set when `before` (photo uploads) fails, cleared on the next answer from the server */
let failure = $state('')
const feedback = $derived(failure ? { source, message: failure } : form?.source === source ? form : null)
const generatedId = $props.id()
const feedbackId = $derived(errorId ?? generatedId)
let initial = ''
// The form can unmount before a save finishes (a new FAQ closes once it is listed).
const snapshot = () => element ? JSON.stringify([...new FormData(element)]) : initial
onMount(() => { if (track) initial = snapshot() })

onDestroy(() => { if (element) admin.dirty(element, false) })
</script>

<form
  bind:this={element}
  method="POST"
  {action}
  {id}
  class="admin-form"
  aria-busy={pending}
  oninput={() => {
    if (track) {
      dirty = snapshot() !== initial
      admin.dirty(element, dirty)
    }
    onedit?.(element)
  }}

  use:enhance={async ({ cancel, formElement, formData }) => {
    if (pending || (confirm && !window.confirm(confirm))) {
      cancel()
      return
    }
    if (confirm) formData.set('confirmed', 'true')
    pending = true
    failure = ''
    try {
      await before?.(formData)
    } catch (cause) {
      failure = cause instanceof Error ? cause.message : 'Foto gagal diunggah. Coba lagi.'
      pending = false
      cancel()
      return
    }
    const finish = optimistic?.(formData)
    return async ({ result, update }) => {
      const applied = result.type === 'success' || result.type === 'redirect'
      try {
        if (applied) {
          dirty = false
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
        if (track && applied && result.type === 'success') {
          await tick()
          // a draft re-check can run before this point, against the old snapshot
          initial = snapshot()
          dirty = false
          admin.dirty(formElement, false)
        }
      }
    }
  }}
>
  <input type="hidden" name="source" value={source} />
  <fieldset disabled={pending}>
    {@render children(pending, feedback?.field, feedback?.message ? feedbackId : undefined, dirty || Boolean(feedback?.message))}
  </fieldset>
  {#if feedback?.message}
    <p class="field-error" id={feedbackId} role="alert">{feedback.message}</p>
  {:else if feedback?.saved}
    <noscript><p role="status">Tersimpan. Tampil di web dalam ±1 menit</p></noscript>
  {/if}
</form>

<style>
fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
</style>

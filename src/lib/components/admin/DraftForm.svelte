<script>
// One admin page as a draft. Every change is saved to the database a moment after typing stops (the web does
// not change); Publikasikan runs the page's save action, which also removes the draft; Hapus draf throws it away.
import { enhance } from '$app/forms'
import { beforeNavigate } from '$app/navigation'
import { onMount, tick, untrack } from 'svelte'
import { useAdmin } from './context'
import { focusError, reserveDraftBar } from './draft-form'

/** @typedef {import('./context').Feedback} Feedback */
/**
 * @type {{ id: string, draftKey: string, source: string, action?: string, form?: Feedback | null, savedAt?: string | null,
 *   message?: string, pending?: boolean, ondiscard?: () => Promise<unknown> | void,
 *   children: import('svelte').Snippet<[boolean, string | undefined, string | undefined]> }}
 */
let { id, draftKey, source, action = '?/save', form, savedAt = null, message, pending = $bindable(false), ondiscard, children } = $props()
const admin = useAdmin()
const errorId = `${untrack(() => id)}-error`
/** @type {HTMLFormElement} */
let element
let saved = ''
let timer = 0
/** @type {Promise<unknown>} */
let inflight = Promise.resolve()
let settling = true
let mounted = false
let saves = 0
let queued = ''
let clearError = () => {}
let status = $state('')
let draftAt = $state(untrack(() => savedAt))
$effect(() => { draftAt = savedAt })
/** cleared when the draft changes again, so an old publish error does not stick */
let shown = $state(/** @type {Feedback | null | undefined} */ (null))
$effect(() => { shown = form })
const feedback = $derived(shown?.source === source ? shown : null)

// the form can be gone already (Hapus draf on a new product leaves the page)
const snapshot = () => element ? JSON.stringify([...new FormData(element)].filter(([, value]) => typeof value === 'string')) : saved
const syncDirty = () => { if (mounted) admin.dirty(element, saves > 0 || snapshot() !== saved) }

onMount(() => {
  mounted = true
  tick().then(() => {
    if (!mounted) return
    saved = snapshot()
    settling = false
  })
  return () => {
    mounted = false
    clearTimeout(timer)
    clearError()
    admin.dirty(element, false)
  }
})

function changed() {
  if (settling || pending) return
  syncDirty()
  clearTimeout(timer)
  timer = 0
  if (snapshot() === saved && !saves) { status = ''; return }
  clearError()
  shown = null
  status = 'unsaved'
  timer = window.setTimeout(persist, 1200)
}

/** @param {boolean} [leaving] keepalive request when the page is closing */
function persist(leaving = false) {
  clearTimeout(timer)
  timer = 0
  const body = snapshot()
  if ((!saves && body === saved) || (saves && body === queued)) return inflight
  queued = body
  saves++
  syncDirty()
  status = 'saving'
  inflight = inflight.then(async () => {
    try {
      const response = await fetch('/admin/api/draft', {
        method: 'POST', keepalive: leaving, headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ key: draftKey, entries: JSON.parse(body) }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message)
      saved = body
      draftAt = result.savedAt
      status = snapshot() === saved ? '' : 'unsaved'
    } catch {
      status = 'error'
      if (!leaving && mounted) timer = window.setTimeout(persist, 5000)
    } finally {
      saves--
      syncDirty()
    }
  })
  return inflight
}

async function discard() {
  if (!window.confirm('Hapus draf? Semua perubahan yang belum dipublikasikan hilang.')) return
  settling = true
  clearTimeout(timer)
  timer = 0
  pending = true
  let discarded = false
  try {
    await inflight
    const response = await fetch('/admin/api/draft', {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ key: draftKey, discard: true }),
    })
    if (!response.ok) throw new Error()
    discarded = true
    draftAt = null
    status = ''
    saved = snapshot()
    syncDirty()
    await ondiscard?.()
  } catch {
    status = 'error'
  } finally {
    pending = false
    await tick()
    if (discarded) saved = snapshot()
    settling = false
    syncDirty()
  }
}

const time = (/** @type {string} */ value) => new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })

beforeNavigate(({ willUnload }) => { if (timer) persist(willUnload) })
</script>

<svelte:window onpagehide={() => { if (timer) persist(true) }} onkeydown={(event) => {
  // Ctrl+S saves the draft now; publishing stays a deliberate click.
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    persist()
  }
}} />

<form
  bind:this={element}
  method="POST"
  {action}
  {id}
  class="admin-form"
  aria-busy={pending}
  oninput={changed}
  use:enhance={async ({ cancel }) => {
    if (pending || admin.uploading) {
      cancel()
      return
    }
    pending = true
    settling = true
    clearTimeout(timer)
    timer = 0
    await inflight
    return async ({ result, update }) => {
      const published = result.type === 'success' || result.type === 'redirect'
      try {
        if (published) {
          saved = snapshot()
          syncDirty()
        }
        if (result.type === 'success') admin.saved()
        await update({ reset: false })
        if (result.type === 'failure' && 'field' in (result.data ?? {})) {
          pending = false
          await tick()
          clearError()
          clearError = focusError(element, String(result.data?.field), errorId)
        }
      } finally {
        pending = false
        await tick()
        if (published) {
          draftAt = null
          saved = snapshot()
        }
        settling = false
        syncDirty()
      }
    }
  }}
>
  <input type="hidden" name="source" value={source} />
  <fieldset disabled={pending}>
    {@render children(pending, feedback?.field, feedback?.message ? errorId : undefined)}
  </fieldset>
</form>

{#if draftAt || status || pending || feedback?.message || admin.uploading}
  <div class="admin-save floating" role="region" aria-label="Draf" use:reserveDraftBar>
    <span id={errorId} class:field-error={Boolean(feedback?.message || status === 'error')} role={feedback?.message ? 'alert' : 'status'}>
      {#if admin.uploading}Menyiapkan / mengunggah foto…
      {:else if feedback?.message}{feedback.message}
      {:else if message}{message}
      {:else if status === 'unsaved'}Perubahan belum tersimpan
      {:else if status === 'saving'}Menyimpan draf…
      {:else if status === 'error'}Draf belum tersimpan, dicoba lagi…
      {:else if draftAt}Draf tersimpan {time(draftAt)} · belum tampil di web{/if}
    </span>
    <div class="admin-actions">
      <button type="button" class="admin-button" disabled={pending || !draftAt || Boolean(admin.uploading)} onclick={discard}>Hapus draf</button>
      <button type="submit" form={id} class="admin-button primary" disabled={pending || Boolean(admin.uploading)} aria-describedby={admin.uploading ? errorId : undefined}>Publikasikan{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
    </div>
  </div>
{/if}

<style>
fieldset { border: 0; margin: 0; padding: 0; min-width: 0; }
</style>

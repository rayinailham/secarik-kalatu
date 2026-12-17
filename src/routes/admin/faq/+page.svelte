<script>
// The FAQ as the web shows it. Edits, new questions, removals and order wait in the browser until Simpan.
import { tick, untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import EditorSave from '$lib/components/admin/EditorSave.svelte'
import LiveFaqItem from '$lib/components/admin/LiveFaqItem.svelte'
import { touch } from '$lib/components/admin/context'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const FORM = 'faq-edit'
/** @typedef {{ id: string | null, key: string, title: string, body: string }} Entry */
const start = () => data.entries.map(({ id, title, body }) => /** @type {Entry} */ ({ id, key: id, title, body }))
let entries = $state(untrack(start))
const json = $derived(JSON.stringify(entries.map(({ id, title, body }) => ({ id, title, body }))))
$effect(() => {
  json
  touch(FORM)
})
let saving = $state(false)
let revision = $state(0)
/** @type {typeof form} */
let dismissed = $state(null)
const message = $derived(form !== dismissed && form?.source === 'faq' && 'message' in form ? form.message : undefined)

function reset() {
  entries = start()
  dismissed = form
  revision++
  touch(FORM)
}
let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(reset)
  }
})

async function add() {
  entries.push({ id: null, key: crypto.randomUUID(), title: '', body: '' })
  await tick()
  const questions = document.querySelectorAll('.live-faq-item textarea[data-question]')
  const last = questions[questions.length - 1]
  if (last instanceof HTMLTextAreaElement) last.focus()
}

/** @param {number} index @param {number} offset */
function move(index, offset) {
  const [item] = entries.splice(index, 1)
  entries.splice(index + offset, 0, item)
}
</script>

<div class="live-bar">
  <h1>FAQ</h1>
  {#if data.entries.length}<a class="admin-text" href="/#faq" target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
</div>
<p class="live-hint muted">Tampil seperti FAQ di web. Klik pertanyaan atau jawaban untuk mengubahnya; tombol di kanan untuk menggeser dan menghapus. Semua perubahan baru dikirim saat Simpan.</p>

<AdminForm id={FORM} action="?/save" source="faq" form={form === dismissed ? null : form} track bind:pending={saving}>
  {#snippet children(pending, _field, _feedback, dirty)}
    <input type="hidden" name="draft" value={json} />
    <EditorSave {pending} {dirty} {message} oncancel={reset} />
  {/snippet}
</AdminForm>

<section class="live-page live-faq-page" aria-label="Daftar FAQ">
  {#if !entries.length}<p class="live-note">Belum ada pertanyaan. Bagian FAQ tidak tampil di web sampai ada satu.</p>{/if}
  {#key revision}
    <ul class="live-faq-list">
      {#each entries as entry, index (entry.key)}
        <LiveFaqItem bind:entry={entries[index]} {index} count={entries.length} disabled={saving}
          onmove={(offset) => move(index, offset)} onremove={() => entries.splice(index, 1)} />
      {/each}
    </ul>
  {/key}
  <button type="button" class="admin-button live-add" disabled={saving} onclick={add}>+ Tambah pertanyaan</button>
</section>

<style>
.live-faq-page { padding: clamp(20px, 4vw, 56px); }
.live-faq-list { list-style: none; margin: 0; padding: 0; }
</style>

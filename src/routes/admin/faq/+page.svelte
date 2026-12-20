<script>
// The FAQ as the web shows it. Edits, new questions, removals and order are a draft, saved automatically,
// shown on the web after Publikasikan.
import { invalidateAll } from '$app/navigation'
import { tick, untrack } from 'svelte'
import DraftForm from '$lib/components/admin/DraftForm.svelte'
import LiveFaqItem from '$lib/components/admin/LiveFaqItem.svelte'
import { touch } from '$lib/components/admin/context'
import { serializeDraftGuideMediaItem } from '$lib/faq-media'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
const FORM = 'faq-edit'
/** @typedef {import('$lib/faq-media').EditableGuideMedia} EditableGuideMedia */
/** @typedef {{ id: string | null, key: string, title: string, body: string, media: EditableGuideMedia[] }} Entry */
const start = () => data.entries.map(({ id, title, body, media }) => /** @type {Entry} */ ({
  id,
  key: id ?? crypto.randomUUID(),
  title,
  body,
  media: (media ?? []).map((item) => ({ ...item })),
}))
let entries = $state(untrack(start))
const json = $derived(JSON.stringify(entries.map(({ id, title, body, media }) => ({
  id,
  title,
  body,
  media: media.map(serializeDraftGuideMediaItem),
}))))
$effect(() => {
  json
  touch(FORM)
})
let saving = $state(false)
let revision = $state(0)
function reset() {
  entries = start()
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
  entries.push({ id: null, key: crypto.randomUUID(), title: '', body: '', media: [] })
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
  {#if data.live}<a class="admin-text" href="/#faq" target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
</div>
<p class="live-hint muted">Tampil seperti FAQ di web. Klik pertanyaan atau jawaban untuk mengubahnya; tombol di kanan untuk menggeser dan menghapus. Semua perubahan tersimpan otomatis sebagai draf, baru tampil di web setelah <strong>Publikasikan</strong>.</p>

<DraftForm id={FORM} draftKey="faq" source="faq" {form} savedAt={data.savedAt} bind:pending={saving} ondiscard={invalidateAll}>
  {#snippet children()}
    <input type="hidden" name="draft" value={json} />
  {/snippet}
</DraftForm>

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

<script>
// One FAQ row drawn like the web accordion: the question is edited in place, the answer shows as the web renders it
// until it is clicked, then as its source text.
import { onMount, tick, untrack } from 'svelte'
import AdminForm from './AdminForm.svelte'
import MoveButtons from './MoveButtons.svelte'
import { grow } from './grow'
import FaqBody from '../FaqBody.svelte'

/** @type {{ entry?: { id: string, title: string, body: string }, index?: number, count?: number, form?: import('./context').Feedback | null, onclose?: () => void }} */
const { entry, index = 0, count = 0, form, onclose } = $props()
let title = $state(untrack(() => entry?.title ?? ''))
let body = $state(untrack(() => entry?.body ?? ''))
let open = $state(untrack(() => !entry))
let editing = $state(untrack(() => !entry))
const uid = $props.id()
/** @type {HTMLTextAreaElement} */
let question
/** @type {HTMLTextAreaElement} */
let answer

onMount(() => { if (!entry) question.focus() })

async function edit() {
  editing = true
  await tick()
  answer.focus()
}

function cancel() {
  title = entry?.title ?? ''
  body = entry?.body ?? ''
  editing = false
  tick().then(() => question.form?.dispatchEvent(new Event('input', { bubbles: true })))
}
</script>

<li class="live-faq-item">
  <AdminForm action={entry ? '?/save' : '?/add'} source={entry?.id ?? 'add'} {form} track>
    {#snippet children(pending, field, feedback, dirty)}
      {#if entry}<input type="hidden" name="id" value={entry.id} />{/if}
      <div class="live-faq-question">
        <button type="button" class="live-faq-toggle" class:is-open={open} aria-expanded={open} aria-controls={`${uid}-answer`} aria-label={open ? 'Tutup jawaban' : 'Buka jawaban'} onclick={() => open = !open}><span aria-hidden="true">›</span></button>
        <span class="live-grow block"><textarea bind:this={question} use:grow name="title" rows="1" cols="1" maxlength="160" required bind:value={title} placeholder="Tulis pertanyaan…" aria-label="Pertanyaan"
          aria-invalid={field === 'title'} aria-describedby={field === 'title' ? feedback : undefined}
          onfocus={() => open = true} onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (open) edit() } }}></textarea></span>
      </div>
      <div id={`${uid}-answer`} class="live-faq-answer" hidden={!open}>
        <div hidden={!(editing || dirty || !body.trim())}>
          <span class="live-grow block"><textarea bind:this={answer} use:grow name="body" rows="1" cols="1" maxlength="8000" required bind:value={body} placeholder="Tulis jawaban…" aria-label="Jawaban"
            aria-invalid={field === 'body'} aria-describedby={field === 'body' ? feedback : undefined} onblur={() => editing = false}></textarea></span>
          <p class="live-note">Tautan: [teks](#catalog) atau [teks](https://…). Tebal: **teks**. Daftar: baris diawali “- ” atau “1. ”.</p>
        </div>
        {#if !(editing || dirty || !body.trim())}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <div class="live-faq-preview" onclick={(event) => { event.preventDefault(); edit() }}><FaqBody {body} /></div>
          <button type="button" class="admin-button live-faq-edit" onclick={edit}>Ubah jawaban</button>
        {/if}
      </div>
      {#if dirty || !entry}
        <div class="live-faq-save">
          <button class="admin-button primary" type="submit" disabled={pending}>{entry ? 'Simpan' : 'Tambah'}{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
          <button class="admin-button" type="button" disabled={pending} onclick={entry ? cancel : onclose}>Batal</button>
        </div>
      {/if}
    {/snippet}
  </AdminForm>
  {#if entry}
    <div class="live-faq-tools" role="group" aria-label={`Atur ${entry.title}`}>
      <MoveButtons action="?/move" id={entry.id} title={entry.title} {index} {count} {form} />
      <AdminForm action="?/delete" source={`delete-${entry.id}`} {form} confirm={`Hapus FAQ ${entry.title}?`}>
        {#snippet children(pending)}
          <input type="hidden" name="id" value={entry.id} />
          <button class="admin-button danger" type="submit" disabled={pending} aria-label={`Hapus ${entry.title}`}>Hapus{#if pending}<span class="admin-spinner" aria-hidden="true"></span>{/if}</button>
        {/snippet}
      </AdminForm>
    </div>
  {/if}
</li>

<style>
.live-faq-item { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 16px; align-items: start; padding-block: 10px; border-bottom: 1px solid var(--line); }
.live-faq-question { display: flex; align-items: flex-start; gap: 8px; font-size: clamp(22px, 3vw, 28px); line-height: 1.3; }
.live-faq-question .live-grow { flex: 1; margin-top: 6px; }
.live-faq-toggle { flex: none; display: grid; place-items: center; width: 36px; height: 44px; padding: 0; font-size: inherit; }
.live-faq-toggle span { display: inline-block; transition: transform 180ms var(--ease-out); }
.live-faq-toggle.is-open span { transform: rotate(90deg); }
.live-faq-answer { max-width: 76ch; padding: 6px 0 16px 44px; font-size: clamp(18px, 2vw, 21px); }
.live-faq-preview { cursor: text; border: 1px dashed #e4d9d3; border-radius: 4px; padding: 4px; margin: -5px; }
.live-faq-edit { margin-top: 14px; font: 14px var(--admin-font); }
.live-faq-save { display: flex; gap: 8px; padding: 0 0 12px 44px; font: 14px var(--admin-font); }
.live-faq-tools { display: flex; gap: 6px; padding-top: 6px; font: 14px var(--admin-font); color: var(--admin-ink); }
.live-faq-tools :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 9px; }
@media (hover: hover) and (pointer: fine) { .live-faq-preview:hover { border-color: var(--admin-field); } }
@media (max-width: 760px) {
  .live-faq-item { grid-template-columns: 1fr; }
  .live-faq-answer, .live-faq-save { padding-left: 0; }
  .live-faq-tools { padding: 0 0 6px 44px; }
}
@media (prefers-reduced-motion: reduce) { .live-faq-toggle span { transition: none; } }
</style>

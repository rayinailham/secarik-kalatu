<script>
// One FAQ row drawn like the web accordion: the question is edited in place, the answer shows as the web renders it
// until it is clicked, then as its source text. Part of the FAQ page draft.
import { tick, untrack } from 'svelte'
import { isHowToOrderTitle } from '$lib/faq'
import { grow } from './grow'
import FaqBody from '../FaqBody.svelte'
import GuideMediaEditor from './GuideMediaEditor.svelte'

/** @type {{ entry: { id: string | null, title: string, body: string, media: import('$lib/faq-media').EditableGuideMedia[] }, index: number, count: number, disabled?: boolean, onmove: (offset: number) => void, onremove: () => void }} */
let { entry = $bindable(), index, count, disabled = false, onmove, onremove } = $props()
let open = $state(untrack(() => !entry.id))
let editing = $state(untrack(() => !entry.id))
const uid = $props.id()
/** @type {HTMLTextAreaElement} */
let answer
const label = $derived(entry.title.trim() || `pertanyaan ${index + 1}`)
const isOrderGuide = $derived(isHowToOrderTitle(entry.title))
const showMediaEditor = $derived(isOrderGuide || entry.media.length > 0)

async function edit() {
  editing = true
  await tick()
  answer.focus()
}
</script>

<li class="live-faq-item">
  <div>
    <div class="live-faq-question">
      <button type="button" class="live-faq-toggle" class:is-open={open} aria-expanded={open} aria-controls={`${uid}-answer`} aria-label={open ? 'Tutup jawaban' : 'Buka jawaban'} onclick={() => open = !open}><span aria-hidden="true">›</span></button>
      <span class="live-grow block"><textarea use:grow data-question rows="1" cols="1" maxlength="160" bind:value={entry.title} {disabled} placeholder="Tulis pertanyaan…" aria-label={`Pertanyaan ${index + 1}`}
        onfocus={() => open = true} onkeydown={(event) => { if (event.key === 'Enter') { event.preventDefault(); if (open) edit() } }}></textarea></span>
    </div>
    {#if isOrderGuide}
      <p class="live-note live-faq-guide-note">Entri ini tampil di halaman khusus <strong>/how-to-order</strong> dan tidak ditampilkan di daftar FAQ beranda. Pertahankan judul “How To Order” agar tautan navigasi tetap mengarah ke sini.</p>
    {:else if entry.media.length}
      <p class="live-note live-faq-guide-note">Media terlampir hanya tampil di halaman <strong>/how-to-order</strong> saat judul entri ini adalah “How To Order”.</p>
    {/if}
    <div id={`${uid}-answer`} class="live-faq-answer" hidden={!open}>
      <div hidden={!(editing || !entry.body.trim())}>
        <span class="live-grow block"><textarea bind:this={answer} use:grow rows="1" cols="1" maxlength="8000" bind:value={entry.body} {disabled} placeholder="Tulis jawaban…" aria-label={`Jawaban ${index + 1}`}
          onblur={() => editing = false}></textarea></span>
        <p class="live-note">Tautan: [teks](#catalog) atau [teks](https://…). Tebal: **teks**. Daftar: baris diawali “- ” atau “1. ”.</p>
      </div>
      {#if !(editing || !entry.body.trim())}
        <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
        <div class="live-faq-preview" onclick={(event) => { event.preventDefault(); edit() }}><FaqBody body={entry.body} /></div>
        <button type="button" class="admin-button live-faq-edit" {disabled} onclick={edit}>Ubah jawaban</button>
      {/if}
      {#if showMediaEditor}
        <GuideMediaEditor bind:items={entry.media} {disabled} />
      {/if}
    </div>
  </div>
  <div class="live-faq-tools" role="group" aria-label={`Atur ${label}`}>
    <button type="button" class="admin-button" disabled={disabled || index === 0} aria-label={`Naikkan ${label}`} onclick={() => onmove(-1)}><span class="admin-symbol" aria-hidden="true">↑</span></button>
    <button type="button" class="admin-button" disabled={disabled || index === count - 1} aria-label={`Turunkan ${label}`} onclick={() => onmove(1)}><span class="admin-symbol" aria-hidden="true">↓</span></button>
    <button type="button" class="admin-button danger" {disabled} aria-label={`Hapus ${label}`} onclick={onremove}>Hapus</button>
  </div>
</li>

<style>
.live-faq-item { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 16px; align-items: start; padding-block: 10px; border-bottom: 1px solid var(--line); }
.live-faq-question { display: flex; align-items: flex-start; gap: 8px; font-size: clamp(22px, 3vw, 28px); line-height: 1.3; }
.live-faq-question .live-grow { flex: 1; margin-top: 6px; }
.live-faq-toggle { flex: none; display: grid; place-items: center; width: 36px; height: 44px; padding: 0; font-size: inherit; }
.live-faq-toggle span { display: inline-block; transition: transform 180ms var(--ease-out); }
.live-faq-toggle.is-open span { transform: rotate(90deg); }
.live-faq-answer { max-width: 76ch; padding: 6px 0 16px 44px; font-size: clamp(18px, 2vw, 21px); }
.live-faq-guide-note { padding-left: 44px; margin-top: 2px; }
.live-faq-preview { cursor: text; border: 1px dashed #e4d9d3; border-radius: 4px; padding: 4px; margin: -5px; }
.live-faq-edit { margin-top: 14px; font: 14px var(--admin-font); }
.live-faq-tools { display: flex; gap: 6px; padding-top: 6px; font: 14px var(--admin-font); color: var(--admin-ink); }
.live-faq-tools :global(.admin-button) { min-height: 36px; min-width: 36px; padding: 4px 9px; }
@media (hover: hover) and (pointer: fine) { .live-faq-preview:hover { border-color: var(--admin-field); } }
@media (max-width: 760px) {
  .live-faq-item { grid-template-columns: 1fr; }
  .live-faq-answer { padding-left: 0; }
  .live-faq-tools { padding: 0 0 6px 44px; }
}
@media (prefers-reduced-motion: reduce) { .live-faq-toggle span { transition: none; } }
</style>

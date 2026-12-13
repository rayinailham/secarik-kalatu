<script>
import LiveFaqItem from '$lib/components/admin/LiveFaqItem.svelte'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
let adding = $state(false)
let known = -1
// A saved new question shows up in the list, so its blank form closes.
$effect(() => {
  const count = data.entries.length
  if (known >= 0 && count > known) adding = false
  known = count
})
</script>

<div class="live-bar">
  <h1>FAQ</h1>
  {#if data.entries.length}<a class="admin-text" href="/#faq" target="_blank" rel="noopener">Lihat di web ↗</a>{/if}
</div>
<p class="live-hint muted">Tampil seperti FAQ di web. Klik pertanyaan atau jawaban untuk mengubahnya, lalu Simpan. Tombol di kanan untuk menggeser dan menghapus.</p>

<section class="live-page live-faq-page" aria-label="Daftar FAQ">
  {#if !data.entries.length && !adding}<p class="live-note">Belum ada pertanyaan. Bagian FAQ tidak tampil di web sampai ada satu.</p>{/if}
  <ul class="live-faq-list">
    {#each data.entries as entry, index (entry.id)}
      <LiveFaqItem {entry} {index} count={data.entries.length} {form} />
    {/each}
    {#if adding}<LiveFaqItem {form} onclose={() => adding = false} />{/if}
  </ul>
  {#if !adding}<button type="button" class="admin-button live-add" onclick={() => adding = true}>+ Tambah pertanyaan</button>{/if}
</section>

<style>
.live-faq-page { padding: clamp(20px, 4vw, 56px); }
.live-faq-list { list-style: none; margin: 0; padding: 0; }
</style>

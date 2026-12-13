<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import MoveButtons from '$lib/components/admin/MoveButtons.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
</script>

{#snippet fields(entry, field, feedback)}
  <label>Pertanyaan
    <input name="title" defaultValue={entry?.title ?? ''} maxlength="160" required aria-invalid={field === 'title'} aria-describedby={field === 'title' ? feedback : undefined} />
  </label>
  <label>Jawaban
    <textarea name="body" defaultValue={entry?.body ?? ''} maxlength="8000" rows="5" required aria-invalid={field === 'body'} aria-describedby={field === 'body' ? feedback : undefined}></textarea>
    <small>Tautan ditulis seperti [katalog](#catalog).</small>
  </label>
{/snippet}
<div class="admin-heading"><h1>FAQ</h1></div>
{#if !data.entries.length}<p class="muted">Belum ada pertanyaan.</p>{/if}
<div class="admin-stack">
  {#each data.entries as entry, index (entry.id)}
    <section class="admin-panel">
      <h2>{entry.title}</h2>
      <AdminForm action="?/save" source={entry.id} {form} track>
        {#snippet children(pending, field, feedback)}
          <input type="hidden" name="id" value={entry.id} />
          <div class="admin-stack">
            {@render fields(entry, field, feedback)}
            <div><button class="admin-button" type="submit" disabled={pending}>Simpan</button></div>
          </div>
        {/snippet}
      </AdminForm>
      <div class="admin-actions">
        <MoveButtons action="?/move" id={entry.id} title={entry.title} {index} count={data.entries.length} {form} />
        <AdminForm action="?/delete" source={`delete-${entry.id}`} {form} confirm={`Hapus FAQ ${entry.title}?`}>
          {#snippet children(pending)}
            <input type="hidden" name="id" value={entry.id} />
            <SaveButton {pending} label="Hapus FAQ" danger />
          {/snippet}
        </AdminForm>
      </div>
    </section>
  {/each}
  <section class="admin-panel">
    <h2>Tambah FAQ</h2>
    <AdminForm action="?/add" source="add" {form} track reset>
      {#snippet children(pending, field, feedback)}
        <div class="admin-stack">
          {@render fields(null, field, feedback)}
          <div><SaveButton {pending} label="Tambah FAQ" /></div>
        </div>
      {/snippet}
    </AdminForm>
  </section>
</div>

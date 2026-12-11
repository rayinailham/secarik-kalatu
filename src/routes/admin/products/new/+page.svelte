<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import ProductFields from '$lib/components/admin/ProductFields.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
/** @type {{ form: import('./$types').ActionData }} */
const { form } = $props()
</script>

<a class="admin-text" href="/admin">‹ Produk</a>
<div class="admin-heading"><h1>Tambah produk</h1></div>
<AdminForm source="create" {form} track>
  {#snippet children(pending, field, feedback)}
    <div class="admin-stack">
      <ProductFields {pending} {field} {feedback} />
      <div class="admin-save">
        <span class="muted">Disimpan sebagai draf.</span>
        <SaveButton {pending} label="Simpan produk" />
      </div>
    </div>
  {/snippet}
</AdminForm>

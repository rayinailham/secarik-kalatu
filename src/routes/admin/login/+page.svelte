<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
/** @type {{ form: import('./$types').ActionData }} */
const { form } = $props()
</script>

<section class="admin-login">
  <div class="admin-heading"><h1>Masuk admin</h1></div>
  <AdminForm source="login" form={form ? { ...form, source: 'login' } : null} saved={false}>
    {#snippet children(pending)}
      <div class="admin-panel">
        <label>Nama pengguna
          <input name="username" autocomplete="username" required maxlength="100" />
        </label>
        <label>Kata sandi
          <input name="password" type="password" autocomplete="current-password" required maxlength="1024" />
        </label>
        <div><SaveButton {pending} label="Masuk" /></div>
      </div>
    {/snippet}
  </AdminForm>
</section>

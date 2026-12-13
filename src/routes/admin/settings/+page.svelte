<script>
import { untrack } from 'svelte'
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
import { orderMessage, whatsappLink } from '$lib/contact'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
let number = $state(untrack(() => data.settings.whatsapp))
let template = $state(untrack(() => data.settings.wa_template))
const valid = $derived(/^[1-9]\d{6,14}$/.test(number))
const preview = $derived(orderMessage(template, 'Porta Book Pouch', 'Mata'))
</script>

<div class="admin-heading"><h1>Pengaturan</h1></div>
<AdminForm source="settings" {form} track>
  {#snippet children(pending, field, feedback)}
    <div class="admin-stack">
      <section class="admin-panel">
        <h2>WhatsApp</h2>
        <label>Nomor WhatsApp
          <input name="whatsapp" bind:value={number} inputmode="numeric" pattern={'[1-9][0-9]{6,14}'} maxlength="15" required aria-invalid={field === 'whatsapp'} aria-describedby={field === 'whatsapp' ? feedback : undefined} />
          <small>Gunakan kode negara tanpa tanda +, misalnya 62812…</small>
        </label>
        {#if valid}<a class="admin-text" href={whatsappLink(number, preview)} target="_blank" rel="noopener">wa.me/{number}</a>{/if}
        <label>Pesan WhatsApp
          <textarea name="wa_template" rows="4" maxlength="1000" bind:value={template} required aria-invalid={field === 'wa_template'} aria-describedby={field === 'wa_template' ? feedback : undefined}></textarea>
          <small>Gunakan <code>{'{product}'}</code> untuk nama produk dan <code>{'{variant}'}</code> untuk nama varian.</small>
        </label>
        <div class="preview">
          <h3>Pratinjau pesan</h3>
          <p>{preview}</p>
        </div>
      </section>
      <section class="admin-panel">
        <h2>Kontak dan media sosial</h2>
        <label>Email
          <input name="email" type="email" defaultValue={data.settings.email} maxlength="254" required aria-invalid={field === 'email'} aria-describedby={field === 'email' ? feedback : undefined} />
        </label>
        <label>Instagram
          <input name="instagram" type="url" defaultValue={data.settings.instagram} maxlength="300" required aria-invalid={field === 'instagram'} aria-describedby={field === 'instagram' ? feedback : undefined} />
        </label>
        <label>TikTok
          <input name="tiktok" type="url" defaultValue={data.settings.tiktok} maxlength="300" required aria-invalid={field === 'tiktok'} aria-describedby={field === 'tiktok' ? feedback : undefined} />
        </label>
      </section>
      <div class="admin-save"><SaveButton {pending} label="Simpan pengaturan" /></div>
    </div>
  {/snippet}
</AdminForm>
<style>
.preview { padding: 12px; background: var(--admin-paper); border-inline-start: 2px solid var(--admin-field); }
.preview p { white-space: pre-wrap; margin-top: 6px; }
</style>

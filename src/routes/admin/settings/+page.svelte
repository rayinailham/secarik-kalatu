<script>
// Contact settings shown where buyers meet them: the WhatsApp order chat and the contact links on the web.
import { untrack } from 'svelte'
import { invalidateAll } from '$app/navigation'
import DraftForm from '$lib/components/admin/DraftForm.svelte'
import { grow } from '$lib/components/admin/grow'
import SocialLinks from '$lib/components/SocialLinks.svelte'
import { orderMessage, whatsappLink } from '$lib/contact'
/** @type {{ data: import('./$types').PageData, form: import('./$types').ActionData }} */
const { data, form } = $props()
let draft = $state(untrack(() => ({ ...data.settings })))
let revision = $state(0)
const valid = $derived(/^[1-9]\d{6,14}$/.test(draft.whatsapp))
const preview = $derived(orderMessage(draft.wa_template, 'Porta Book Pouch', 'Mata'))

let seen = untrack(() => data)
$effect.pre(() => {
  if (data !== seen) {
    seen = data
    untrack(() => {
      draft = { ...data.settings }
      revision++
    })
  }
})
</script>

<div class="live-bar"><h1>Pengaturan</h1></div>
<p class="live-hint muted">Kontak toko, tampil seperti yang dilihat pembeli. Klik teks bergaris putus-putus untuk mengubahnya, perubahan tersimpan otomatis sebagai draf dan baru dipakai di web setelah <strong>Publikasikan</strong>.</p>

<DraftForm id="settings-form" draftKey="settings" source="settings" {form} savedAt={data.savedAt} ondiscard={invalidateAll}>
  {#snippet children(pending, field, describedby)}
  {#key revision}
      {@const invalid = (/** @type {string} */ key) => ({ 'aria-invalid': field === key, 'aria-describedby': field === key ? describedby : undefined })}
      <div class="live-settings">
        <section class="live-part" aria-labelledby="wa-heading">
          <h2 id="wa-heading">Pesan pesanan lewat WhatsApp</h2>
          <div class="live-page live-wa">
            <div class="live-wa-top">
              <img src="/brand/logo-kalatu.webp" width="501" height="244" alt="" />
              <div>
                <b>secarik.kalatu</b>
                <span class="live-wa-number">+<span class="live-grow"><input use:grow size="1" name="whatsapp" bind:value={draft.whatsapp} inputmode="numeric" pattern={'[1-9][0-9]{6,14}'} maxlength="15" required aria-label="Nomor WhatsApp, dengan kode negara tanpa +" {...invalid('whatsapp')} /></span></span>
              </div>
            </div>
            <div class="live-wa-chat">
              <p class="live-wa-day">Contoh: pembeli menekan tombol pesan di Porta Book Pouch, varian Mata</p>
              <p class="live-wa-bubble">{preview}<small>12.00 ✓✓</small></p>
            </div>
            <label class="live-wa-compose">
              <span>Isi pesan yang disiapkan</span>
              <span class="live-grow block"><textarea use:grow name="wa_template" rows="1" cols="1" maxlength="1000" required bind:value={draft.wa_template} {...invalid('wa_template')}></textarea></span>
            </label>
          </div>
          <p class="live-note"><code>{'{product}'}</code> diganti nama produk, <code>{'{variant}'}</code> diganti nama varian. Nomor ditulis dengan kode negara tanpa +, misalnya 62812….</p>
          {#if valid}<a class="admin-text" href={whatsappLink(draft.whatsapp, preview)} target="_blank" rel="noopener">Coba buka chat ini di WhatsApp ↗</a>
          {:else}<p class="field-error">Nomor belum benar: 7 sampai 15 angka, diawali kode negara.</p>{/if}
        </section>

        <section class="live-part" aria-labelledby="contact-heading">
          <h2 id="contact-heading">Kontak dan media sosial</h2>
          <div class="live-page live-contact">
            <div>
              <p class="eyebrow">Pesan</p>
              <p>WhatsApp <span class="muted-ink">+{draft.whatsapp}</span></p>
              <label>Email <span class="live-grow block"><input use:grow size="1" name="email" type="email" bind:value={draft.email} maxlength="254" required {...invalid('email')} /></span></label>
            </div>
            <div>
              <p class="eyebrow">Cerita</p>
              <label>Instagram <span class="live-grow block"><input use:grow size="1" name="instagram" type="url" bind:value={draft.instagram} maxlength="300" required {...invalid('instagram')} /></span></label>
              <label>TikTok <span class="live-grow block"><input use:grow size="1" name="tiktok" type="url" bind:value={draft.tiktok} maxlength="300" required {...invalid('tiktok')} /></span></label>
            </div>
            <div class="live-contact-icons">
              <p class="eyebrow">Ikon di beranda</p>
              <SocialLinks settings={draft} />
            </div>
          </div>
          <p class="live-note">Dipakai di hero, footer, tombol pesan produk, dan tautan kontak di FAQ.</p>
        </section>
      </div>
  {/key}
  {/snippet}
</DraftForm>

<style>
.live-settings { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 32px; align-items: start; }
.live-part { display: grid; gap: 10px; }
.live-part h2 { margin: 0; font-size: 18px; }
.live-part > .admin-text, .live-part > .field-error { justify-self: start; }

.live-wa { overflow: hidden; font: 15px/1.45 var(--admin-font); color: #111b21; }
.live-wa-top { display: flex; align-items: center; gap: 10px; padding: 10px 14px; background: #f0f2f5; border-bottom: 1px solid #e9edef; }
.live-wa-top img { flex: none; width: 44px; height: 44px; object-fit: contain; padding: 6px 3px; border-radius: 50%; background: #fff; }
.live-wa-top > div { display: grid; min-width: 0; }
.live-wa-number { display: flex; align-items: baseline; color: #54656f; font-size: 14px; }
.live-wa-chat { display: grid; gap: 10px; padding: 16px 14px 20px; background: #efeae2; }
.live-wa-day { justify-self: center; margin: 0; padding: 4px 10px; border-radius: 8px; background: #fff; color: #54656f; font-size: 12.5px; text-align: center; }
.live-wa-bubble { justify-self: end; max-width: 85%; margin: 0; padding: 7px 10px 6px; border-radius: 8px 0 8px 8px; background: #d9fdd3; white-space: pre-wrap; overflow-wrap: anywhere; box-shadow: 0 1px 0.5px #0b141a21; }
.live-wa-bubble small { float: right; margin: 8px 0 -4px 12px; color: #667781; font-size: 11px; }
.live-wa-compose { display: grid; gap: 6px; padding: 10px 14px 14px; background: #f0f2f5; font-size: 13px; color: #54656f; }
:global(.admin-console) .live-page .live-wa-compose textarea { padding: 9px 12px; border-radius: 8px; background: #fff; color: #111b21; font-size: 15px; }
.live-wa-compose .live-grow.block { width: 100%; margin: 0; }
.live-wa-compose .live-grow::after { padding: 9px 12px; }

.live-contact { display: grid; gap: 22px; padding: clamp(20px, 3vw, 32px); background: #f1e9d9; font-size: 16px; letter-spacing: 0.03em; }
.live-contact > div { display: grid; gap: 10px; }
.live-contact p { margin: 0; }
.live-contact .eyebrow { color: var(--ink); }
.live-contact label { display: grid; gap: 2px; font: inherit; color: var(--ink-soft); }
.live-contact label .live-grow { color: var(--ink); }
.muted-ink { color: var(--ink-soft); }
.live-contact-icons :global(.socials) { justify-content: flex-start; }
.live-note code { font-size: 13px; }
@media (max-width: 1100px) { .live-settings { grid-template-columns: 1fr; } }
</style>

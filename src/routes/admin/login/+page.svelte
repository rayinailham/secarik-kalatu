<script>
import AdminForm from '$lib/components/admin/AdminForm.svelte'
import SaveButton from '$lib/components/admin/SaveButton.svelte'
/** @type {{ form: import('./$types').ActionData }} */
const { form } = $props()
let reveal = $state(false)
</script>

<div class="login">
  <!-- The same fabric as the public hero: the one motif that says "this is secarik.kalatu". -->
  <div class="login__fabric" aria-hidden="true">
    <span class="login__mark">secarik.kalatu</span>
  </div>

  <section class="login__panel" aria-labelledby="login-title">
    <div class="login__inner">
      <h1 id="login-title">Masuk</h1>
      <p class="login__lead">Ruang kelola katalog secarik.kalatu.</p>

      <AdminForm source="login" form={form ? { ...form, source: 'login' } : null} saved={false}>
        {#snippet children(pending)}
          <div class="login__fields">
            <label class="login__field">
              <span>Nama pengguna</span>
              <input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required maxlength="100" />
            </label>
            <label class="login__field">
              <span>Kata sandi</span>
              <span class="login__pw">
                <input id="login-password" name="password" type={reveal ? 'text' : 'password'} autocomplete="current-password" required maxlength="1024" />
                <button type="button" class="login__reveal" aria-controls="login-password" aria-pressed={reveal} onclick={() => (reveal = !reveal)}>
                  {reveal ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </span>
            </label>
            <div class="login__submit"><SaveButton {pending} label="Masuk" /></div>
          </div>
        {/snippet}
      </AdminForm>

      <a class="login__back" href="/">‹ Kembali ke situs</a>
    </div>
  </section>
</div>

<style>
.login {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: clamp(150px, 30svh, 260px) 1fr;
  background: var(--admin-paper);
}
.login__fabric {
  position: relative;
  display: grid;
  place-items: end start;
  padding: max(20px, env(safe-area-inset-top)) max(22px, env(safe-area-inset-right)) 20px max(22px, env(safe-area-inset-left));
  background: #2f3a33 url('/hero-fabric-1800.webp') center 47% / cover no-repeat;
  overflow: hidden;
}
/* only a bottom shade, so the cream wordmark reads without dimming the weave */
.login__fabric::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgb(28 22 19 / 0.55), rgb(28 22 19 / 0) 60%);
}
.login__mark {
  position: relative;
  z-index: 1;
  font: 400 clamp(26px, 4vw, 40px)/1 'Fraunces', var(--serif);
  color: #fbf8f4;
}

.login__panel {
  display: grid;
  align-items: start;
  padding: clamp(28px, 6vw, 48px) max(22px, env(safe-area-inset-right)) max(36px, env(safe-area-inset-bottom)) max(22px, env(safe-area-inset-left));
}
.login__inner { width: 100%; max-width: 360px; margin-inline: auto; }
.login h1 { color: var(--admin-ink); margin: 0; font: 400 clamp(38px, 6vw, 48px)/1.14 'Fraunces', var(--serif); }
.login__lead { margin-top: 8px !important; color: var(--admin-muted); font-size: 17px; }

.login__fields { display: grid; gap: 18px; margin-top: 28px; }
.login__field { display: grid; gap: 7px; }
.login__field > span:first-child {
  font: 400 15px/1.2 'Fraunces', var(--serif);
  color: var(--admin-muted);
}
.login .login__field input {
  min-height: 48px;
  padding: 11px 13px;
  border: 1px solid #cdb8aa;
  border-radius: 6px;
  background: #fff;
  transition: border-color 140ms var(--ease-out), box-shadow 140ms var(--ease-out);
}
.login .login__field input:focus-visible {
  outline: none;
  border-color: var(--admin-copper);
  box-shadow: 0 0 0 3px rgb(133 74 40 / 0.18);
}
.login__pw { position: relative; display: block; }
.login .login__pw input { padding-right: 112px; }
.login .login__reveal {
  position: absolute;
  inset-block: 2px;
  right: 2px;
  min-width: 44px;
  padding-inline: 12px;
  border-radius: 4px;
  font: 400 15px/1 var(--admin-font);
  color: var(--admin-copper);
  background: transparent;
}
.login__submit { margin-top: 6px; }
.login__submit :global(.admin-button) {
  width: 100%;
  min-height: 48px;
  border-radius: 6px;
  font: 550 16px/1 var(--admin-font);
}
.login__submit :global(.admin-button:not(:disabled):active) { transform: scale(0.98); }
.login :global(.field-error) { margin-top: 14px; }
.login__back {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  margin-top: 20px;
  color: var(--admin-muted);
  font: 400 15px/1 'Fraunces', var(--serif);
}

@media (hover: hover) {
  .login .login__reveal:hover { background: #f4ebe4; }
  .login__back:hover { color: var(--admin-copper); }
}

/* desktop: fabric left, form right */
@media (min-width: 860px) {
  .login { grid-template-rows: none; grid-template-columns: minmax(0, 1.1fr) minmax(420px, 1fr); }
  .login__fabric { padding: 44px; }
  .login__panel { align-items: center; padding-block: 48px; }
}
@media (prefers-reduced-motion: reduce) {
  .login .login__field input, .login__submit :global(.admin-button) { transition: none; }
}
</style>

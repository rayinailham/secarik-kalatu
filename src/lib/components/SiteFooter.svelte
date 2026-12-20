<script>
import { whatsappLink } from '../contact'

/** @type {{ settings: import('../contact').Settings, store: Awaited<ReturnType<typeof import('../server/public-data').loadStorefront>> }} */
const { settings, store } = $props()
import { useScrollMotion } from '../motion/useScrollMotion'

const year = new Date().getFullYear()
let email = $state('')
/** @type {HTMLDivElement} */
let feature

useScrollMotion((reveal) => {
  reveal([feature], { start: 92, y: 0, duration: 0.35 })
})

/** @param {SubmitEvent} e */
const onSubscribe = (e) => {
  e.preventDefault()
  if (!email) return
  // shortcut: opens a draft in the visitor's email app, use a signup form when a mailing list exists.
  const to = settings.email
  const subject = encodeURIComponent('Ikut perjalanan secarik.kalatu')
  const body = encodeURIComponent(
    `Halo, saya ${email} mau ikut cerita secarik.kalatu.`
  )
  window.location.href = `mailto:${to}?subject=${subject}&body=${body}`
}

const groups = $derived([
  {
    heading: 'Pesan',
    items: [
      { label: 'WhatsApp', href: whatsappLink(settings.whatsapp) },
      { label: 'Email', href: `mailto:${settings.email}` },
    ],
  },
  {
    heading: 'Cerita',
    items: [
      { label: 'TikTok', href: settings.tiktok },
      { label: 'Instagram', href: settings.instagram },
    ],
  },
  {
    heading: 'Studio',
    items: [
      { label: store.studioName },
      { label: store.studioLocation },
      { label: store.studioTagline },
    ],
  },
])
</script>

<footer class="footer" id="footer" aria-label="Site footer">
  <hr class="rule" />

  <div class="footer__layout">
    <div class="footer__inner">
      <div class="shell footer__shell">
        <div class="footer__grid">
          <!-- Left: subscribe + socials -->
          <div class="footer__lead">
            <p class="eyebrow">{store.footerEyebrow}</p>
            <p class="footer__lede">
              {store.newsletter}
            </p>

            <form class="subscribe" onsubmit={onSubscribe}>
              <label class="subscribe__label" for="footer-email">Alamat email</label>
              <input
                id="footer-email"
                bind:value={email}
                class="subscribe__input"
                type="email"
                inputmode="email"
                autocomplete="email"
                required
              />
              <button
                class="subscribe__btn"
                type="submit"
                aria-label="Buka draf email"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    d="M4 12h15M13 6l6 6-6 6"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="1.4"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </form>

            <ul class="socials" role="list">
              <li>
                <a
                  class="socials__a"
                  href={settings.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="none" stroke="currentColor" stroke-width="1.3"/>
                    <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.3"/>
                    <circle cx="17.2" cy="6.8" r="1" fill="currentColor"/>
                  </svg>
                </a>
              </li>
              <li>
                <a
                  class="socials__a"
                  href={settings.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                >
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path
                      d="M14 3v9.6a3.4 3.4 0 1 1-3.4-3.4"
                      fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"
                    />
                    <path
                      d="M14 3c.5 2.4 2.4 4.2 4.8 4.5"
                      fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"
                    />
                  </svg>
                </a>
              </li>
            </ul>
          </div>

          <!-- Middle: link columns -->
          <nav class="footer__nav" aria-label="Tautan footer">
            {#each groups as g (g.heading)}
              <div class="footer__col">
                <p class="eyebrow">{g.heading}</p>
                <ul class="footer__list">
                  {#each g.items as it }
                    <li>
                      {#if it.href}
                        <a
                          class="link"
                          href={it.href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >{it.label}</a>
                      {:else}
                        <span class="footer__text">{it.label}</span>
                      {/if}
                    </li>
                  {/each}
                </ul>
              </div>
            {/each}
          </nav>
        </div>

        <p class="footer__copy">
          &copy; {year} secarik.kalatu by Kalatu. All rights reserved.
        </p>
      </div>
    </div>

    <!-- Right: full-bleed editorial image -->
    <div bind:this={feature} class="footer__feature">
      <img
        src={store.footer.src}
        alt={store.footerAlt}
        loading="lazy"
        decoding="async"
        width={store.footer.width}
        height={store.footer.height}
      />
    </div>
  </div>
</footer>

<style>
.footer {
  background: #f1e9d9;
  color: var(--ink);
}
.footer .eyebrow { color: var(--ink); }

.footer__layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.5fr);
  align-items: stretch;
  min-height: clamp(420px, 60vh, 640px);
}

/* ---------- left content side ---------- */
.footer__inner {
  display: flex;
  align-items: stretch;
  padding-top: clamp(56px, 9vh, 112px);
  padding-bottom: clamp(28px, 4vh, 48px);
}
.footer__shell {
  width: 100%;
  max-width: 980px;
  margin: 0;
  padding-inline: var(--gutter);
  display: flex;
  flex-direction: column;
}

.footer__grid {
  display: grid;
  grid-template-columns: minmax(280px, 1.05fr) minmax(0, 1.4fr);
  gap: clamp(36px, 5vw, 80px);
  align-items: start;
  flex: 1;
}

/* ---------- subscribe block ---------- */
.footer__lead {
  display: grid;
  gap: 18px;
  max-width: 42ch;
}
.footer__lede {
  font-size: 16px;
  line-height: 1.75;
  color: var(--ink);
  margin: 0;
}

.subscribe {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 44px;
  align-items: center;
  border-bottom: 1px solid var(--ink);
  padding-bottom: 6px;
  margin-top: 4px;
}
.subscribe__label {
  grid-column: 1 / -1;
  font-size: 16px;
  font-style: italic;
}
.subscribe__input {
  min-width: 0;
  appearance: none;
  background: transparent;
  border: 0;
  padding: 8px 0;
  font-family: inherit;
  font-size: 17px;
  letter-spacing: 0.04em;
  color: var(--ink);
}
.subscribe__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  color: var(--ink);
  transition: transform 160ms var(--ease-out);
}

/* ---------- socials ---------- */
.socials {
  list-style: none;
  margin: 14px 0 0;
  padding: 0;
  display: flex;
  gap: 14px;
}
.socials__a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border: 1px solid var(--line);
  border-radius: 50%;
  color: var(--ink);
  background: transparent;
  transition:
    transform 160ms var(--ease-out),
    background-color 160ms ease,
    color 160ms ease,
    border-color 160ms ease;
}

/* ---------- nav columns ---------- */
.footer__nav {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, max-content));
  gap: clamp(20px, 3vw, 56px);
}
.footer__col {
  display: grid;
  gap: 14px;
  align-content: start;
}
.footer__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 10px;
}
.footer__list .footer__text,
.link {
  font-size: 16px;
  letter-spacing: 0.03em;
  color: var(--ink);
  overflow-wrap: anywhere;
}
.link {
  position: relative;
  display: inline-block;
  padding-bottom: 2px;
  transition: transform 160ms var(--ease-out);
}
.link::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0.2em;
  height: 1px;
  background: var(--ink);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 160ms var(--ease-out);
}
@media (hover: hover) and (pointer: fine) {
  .subscribe__btn:hover:not(:active) { transform: translateX(4px); }
  .socials__a:hover { background: var(--ink); color: var(--bg); border-color: var(--ink); }
  .link:hover::after { transform: scaleX(1); }
}
@media (pointer: coarse) {
  .subscribe__input, .link { min-height: 44px; }
  .link { display: inline-flex; align-items: center; min-width: 44px; }
  .footer__list:has(a) { gap: 0; }
}

/* ---------- copy ---------- */
.footer__copy {
  margin: clamp(56px, 8vh, 96px) 0 0;
  font-size: 14px;
  letter-spacing: 0.04em;
  color: var(--ink);
}

/* ---------- right feature image ---------- */
.footer__feature {
  position: relative;
  overflow: hidden;
  background: var(--ink);
}
.footer__feature img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: saturate(0.95) contrast(1.02);
}

/* ---------- responsive ---------- */
@media (max-width: 1100px) {
  .footer__layout {
    grid-template-columns: minmax(0, 1fr) minmax(0, 0.4fr);
    min-height: clamp(380px, 56vh, 560px);
  }
  .footer__grid {
    grid-template-columns: 1fr;
    gap: clamp(36px, 5vh, 56px);
  }
  .footer__nav {
    grid-template-columns: repeat(3, minmax(0, max-content));
  }
}

@media (max-width: 820px) {
  .footer__layout {
    grid-template-columns: 1fr;
    min-height: 0;
  }
  .footer__feature {
    aspect-ratio: 5 / 4;
    width: 100%;
    max-height: 60vh;
  }
  .footer__feature img {
    object-position: center 35%;
  }
  .footer__inner {
    padding-top: clamp(36px, 6vh, 64px);
    padding-bottom: clamp(24px, 4vh, 40px);
  }
  .footer__shell {
    max-width: none;
  }
  .footer__lead { max-width: 56ch; }
  .footer__copy { margin-top: clamp(40px, 6vh, 72px); }
}

@media (max-width: 560px) {
  .footer__nav {
    display: flex;
    flex-wrap: wrap;
    gap: 28px 20px;
  }
  .footer__feature {
    aspect-ratio: 4 / 5;
    max-height: 70vh;
  }
  .footer__feature img {
    object-position: center 40%;
  }
  .footer__copy { font-size: 13px; }
  .footer__lede { font-size: 17px; }
  .subscribe__input { font-size: 16px; }
}

@media (max-width: 420px) {
  .footer__feature { aspect-ratio: 3 / 4; }
  .footer__nav { gap: 24px 16px; }
  .footer__col { gap: 12px; }
  .footer__list { gap: 8px; }
}

@media (max-width: 360px) {
  .footer__nav {
    grid-template-columns: 1fr;
    gap: 22px;
  }
  .footer__feature { aspect-ratio: 1 / 1; }
}

@media (prefers-reduced-motion: reduce) {
  .subscribe__btn,
  .socials__a,
  .link,
  .link::after,
  .footer__feature img {
    transition: none;
  }
  .subscribe__btn:hover:not(:active) { transform: none; }
}
</style>




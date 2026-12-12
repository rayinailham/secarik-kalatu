<script>
/** @type {{ tone?: 'light' | 'dark' }} light = sits on the dark hero fabric, dark = sits on paper */
const { tone = 'dark' } = $props()
</script>

<a href="/admin/login" class={tone} aria-label="Buka halaman admin">Admin</a>

<style>
/* Outline box only: present for the owner, quiet for shoppers. */
a {
  --fg: var(--ink, #735e58);
  --edge: color-mix(in srgb, var(--ink, #735e58) 35%, transparent);
  --fg-hover: #46342e;
  position: absolute;
  z-index: 2;
  inset-block-start: max(16px, env(safe-area-inset-top));
  inset-inline-end: max(18px, env(safe-area-inset-right));
  display: grid;
  place-items: center;
  min-height: 32px;
  padding-inline: 12px;
  border: 1px solid var(--edge);
  background: transparent;
  color: var(--fg);
  font-size: 14px;
  letter-spacing: 0.02em;
  transition: opacity 200ms var(--ease-out), color 160ms var(--ease-out), border-color 160ms var(--ease-out);
  @starting-style { opacity: 0; }
}
/* The hero corner is dark weave on desktop but white lace on phones: cream text and edge
   carry a soft dark halo so they read on both, without filling the box. */
a.light {
  --fg: rgb(251 248 244 / 0.9);
  --edge: rgb(251 248 244 / 0.6);
  --fg-hover: rgb(251 248 244);
  text-shadow: 0 0 2px rgb(28 22 19 / 0.55), 0 0 10px rgb(28 22 19 / 0.4);
  box-shadow: 0 0 6px rgb(28 22 19 / 0.22), inset 0 0 6px rgb(28 22 19 / 0.18);
}
/* Portrait screens crop the hero so the corner is white lace: switch to ink, cream halo (same trick as the hero copy). */
@media (orientation: portrait) {
  a.light {
    --fg: #46342e;
    --edge: rgb(70 52 46 / 0.5);
    --fg-hover: #2b1f1b;
    text-shadow: 0 0 6px rgb(255 255 255 / 0.7);
    box-shadow: none;
  }
}
/* 44 px hit area without a 44 px box */
a::before { content: ''; position: absolute; inset: -6px -4px; }
a:focus-visible { outline: 2px solid var(--fg-hover); outline-offset: 3px; }
@media (hover: hover) { a:hover { color: var(--fg-hover); border-color: var(--fg-hover); } }
a:active { opacity: 0.7; }
@media (prefers-reduced-motion: reduce) { a { transition: none; } }
</style>

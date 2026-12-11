<a href="/admin/login" aria-label="Buka halaman admin">Admin</a>

<style>
a {
  position: absolute;
  z-index: 2;
  inset-block-start: max(12px, env(safe-area-inset-top));
  inset-inline-end: max(16px, env(safe-area-inset-right));
  display: grid;
  place-items: center;
  min-height: 44px;
  min-width: 64px;
  padding-inline: 10px;
  border: 1px solid #ac7951;
  background: var(--bg);
  color: #8a532e;
  font-size: 15px;
  transition: opacity 200ms var(--ease-out), background-color 160ms var(--ease-out);
  @starting-style { opacity: 0; }
}
@media (hover: hover) { a:hover { background: var(--bg-soft); } }
@media (prefers-reduced-motion: reduce) { a { transition: none; } }
</style>

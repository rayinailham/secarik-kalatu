<script>
import { beforeNavigate } from '$app/navigation'
import { page } from '$app/state'
import { onDestroy, setContext } from 'svelte'
import { adminContext } from '$lib/components/admin/context'
import './admin.css'

const { children } = $props()
const unsaved = new Set()
const login = $derived(page.route.id === '/admin/login')
let toast = $state(false)
let timer = 0

setContext(adminContext, {
  /** @param {HTMLElement} element @param {boolean} value */
  dirty(element, value) {
    if (value) unsaved.add(element)
    else unsaved.delete(element)
  },
  saved() {
    toast = true
    clearTimeout(timer)
    timer = window.setTimeout(() => toast = false, 5500)
  },
})

beforeNavigate(({ from, to, cancel, willUnload }) => {
  if (!unsaved.size || (!willUnload && from?.url.pathname === to?.url.pathname)) return
  if (willUnload || !window.confirm('Perubahan belum disimpan. Tinggalkan halaman?')) cancel()
})

onDestroy(() => clearTimeout(timer))

/** @param {FocusEvent} event */
function keepVisible(event) {
  const input = event.target
  if (!(input instanceof HTMLInputElement || input instanceof HTMLTextAreaElement)) return
  if (input instanceof HTMLInputElement && ['file', 'checkbox', 'hidden'].includes(input.type)) return
  window.setTimeout(() => {
    if (document.activeElement !== input) return
    const bottom = (window.visualViewport?.height ?? innerHeight) + (window.visualViewport?.offsetTop ?? 0)
    if (input.getBoundingClientRect().bottom > bottom - 84) input.scrollIntoView({ block: 'center', behavior: 'instant' })
  }, 360)
}
</script>

<svelte:head>
  <title>{login ? 'Masuk' : 'Admin'} | secarik.kalatu</title>
</svelte:head>

<div class="admin" onfocusin={keepVisible}>
  {#if login}
    {@render children()}
  {:else}
  <header class="admin-header">
    <div class="admin-shell admin-header-inner">
      <a class="admin-brand" href="/">secarik.kalatu</a>
      {#if !login}
        <form method="POST" action="/admin/logout"><button class="admin-text" type="submit">Keluar</button></form>
        <nav aria-label="Menu admin">
          <a href="/admin" aria-current={page.url.pathname === '/admin' ? 'page' : undefined} class:active={page.route.id !== '/admin/login' && (page.url.pathname === '/admin' || page.url.pathname.startsWith('/admin/products'))}>Produk</a>
          <a href="/admin/faq" aria-current={page.url.pathname === '/admin/faq' ? 'page' : undefined}>FAQ</a>
          <a href="/admin/settings" aria-current={page.url.pathname === '/admin/settings' ? 'page' : undefined}>Pengaturan</a>
        </nav>
      {/if}
    </div>
  </header>
  <div class="admin-shell admin-content">
    {@render children()}
  </div>
  {/if}
  <div class="admin-toast" role="status" class:shown={toast}>
    {#if toast}Tersimpan. Tampil di web dalam ±1 menit{/if}
  </div>
</div>

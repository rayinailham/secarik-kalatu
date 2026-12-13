<script>
import { afterNavigate, beforeNavigate } from '$app/navigation'
import { page } from '$app/state'
import { onDestroy, setContext } from 'svelte'
import { adminContext } from '$lib/components/admin/context'
import './admin.css'

const { children } = $props()
const unsaved = new Set()
const login = $derived(page.route.id === '/admin/login')
const route = $derived(page.route.id)
const productRoute = $derived(route?.startsWith('/admin/products'))
const title = $derived(route === '/admin/products/[id]' ? 'Ubah produk' :
  route === '/admin/products/new' ? 'Tambah produk' :
  route === '/admin/products' ? 'Katalog' :
  route === '/admin/tampilan' ? 'Tampilan toko' :
  route === '/admin/faq' ? 'FAQ' :
  route === '/admin/settings' ? 'Pengaturan' : 'Beranda')
/** @type {HTMLDialogElement | undefined} */
let drawer = $state()
/** @type {HTMLDetailsElement | undefined} */
let account = $state()

afterNavigate(() => {
  drawer?.close()
  if (account) account.open = false
})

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

<svelte:window onresize={() => { if (innerWidth >= 1024) drawer?.close() }} />

<svelte:head>
  <title>{login ? 'Masuk' : title} | secarik.kalatu</title>
</svelte:head>

{#snippet nav()}
  <nav class="admin-nav" aria-label="Menu admin">
    <a href="/admin" aria-current={route === '/admin' ? 'page' : undefined}>Beranda</a>
    <div class="admin-nav-group">
      <span>Produk</span>
      <a href="/admin/products" aria-current={route === '/admin/products' ? 'page' : undefined} class:active={route === '/admin/products/[id]'}>Katalog</a>
      <a href="/admin/products/new" aria-current={route === '/admin/products/new' ? 'page' : undefined}>Tambah produk</a>
    </div>
    <a href="/admin/tampilan" aria-current={route === '/admin/tampilan' ? 'page' : undefined}>Tampilan toko</a>
    <a href="/admin/faq" aria-current={route === '/admin/faq' ? 'page' : undefined}>FAQ</a>
    <a href="/admin/settings" aria-current={route === '/admin/settings' ? 'page' : undefined}>Pengaturan</a>
  </nav>
{/snippet}

<div class="admin" class:admin-console={!login} onfocusin={keepVisible}>
  {#if login}
    {@render children()}
  {:else}
    <aside class="admin-sidebar">
      <a class="admin-brand" href="/admin"><img src="/brand/logo-kalatu.webp" width="501" height="244" alt="secarik.kalatu, ke beranda admin" /></a>
      {@render nav()}
    </aside>
    <header class="admin-header">
      <div class="admin-topbar">
        <button class="admin-button admin-menu" aria-label="Buka menu" aria-haspopup="dialog" onclick={() => drawer?.showModal()}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
        </button>
        <div class="admin-location">
          {#if route !== '/admin'}
            <nav class="admin-breadcrumb" aria-label="Breadcrumb">
              <a href="/admin">Beranda</a>{#if productRoute}<span aria-hidden="true">/</span><span>Produk</span>{/if}
            </nav>
          {/if}
          <span class="admin-page-title">{title}</span>
        </div>
        <div class="admin-header-actions">
          <a class="admin-text" href="/" target="_blank" rel="noopener">Lihat toko ↗</a>
          <details class="admin-account" bind:this={account}>
            <summary class="admin-button" onkeydown={(event) => {
            if (event.key === 'Escape' && account) {
              account.open = false
              account.querySelector('summary')?.focus()
            }
          }}>Akun <span aria-hidden="true">⌄</span></summary>
            <form method="POST" action="/admin/logout"><button class="admin-button" type="submit">Keluar</button></form>
          </details>
        </div>
      </div>
    </header>
    <dialog class="admin-drawer" bind:this={drawer} aria-label="Menu admin" onclick={(event) => {
      if (event.target === drawer) drawer?.close()
    }}>
      <div>
        <div class="admin-drawer-head">
          <a class="admin-brand" href="/admin"><img src="/brand/logo-kalatu.webp" width="501" height="244" alt="secarik.kalatu, ke beranda admin" /></a>
          <button type="button" class="admin-button" aria-label="Tutup menu" onclick={() => drawer?.close()}>×</button>
        </div>
        {@render nav()}
      </div>
    </dialog>
    <div class="admin-shell admin-content">
      {@render children()}
    </div>
  {/if}
  <div class="admin-toast" role="status" class:shown={toast}>
    {#if toast}Tersimpan. Tampil di web dalam ±1 menit{/if}
  </div>
</div>

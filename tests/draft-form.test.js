import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { focusError, reserveDraftBar } from '../src/lib/components/admin/draft-form.js'

// Run the component's actual autosave functions with deterministic timers and no network/DOM.
const source = (await readFile(new URL('../src/lib/components/admin/DraftForm.svelte', import.meta.url), 'utf8'))
  .match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')

async function draft() {
  let value = 'saved'
  let dirty = false
  let mount = () => () => {}
  let nextTimer = 0
  const timers = new Map()
  const requests = []
  const context = vm.createContext({
    $state: (value) => value, $derived: (value) => value, $bindable: (value) => value, $effect() {},
    $props: () => ({ id: 'edit', source: 'product', draftKey: 'product:1' }),
    untrack: (fn) => fn(), tick: () => Promise.resolve(), onMount: (fn) => { mount = fn }, beforeNavigate() {},
    useAdmin: () => ({ dirty: (_, value) => { dirty = value } }),
    FormData: class { *[Symbol.iterator]() { yield ['name', value] } },
    clearTimeout: (id) => timers.delete(id),
    window: { setTimeout(fn, delay) { timers.set(++nextTimer, { fn, delay }); return nextTimer }, confirm: () => true },
    fetch: (_, options) => new Promise((resolve) => requests.push({ options, resolve })),
  })
  vm.runInContext(`${source}\nelement = {};`, context)
  const cleanup = mount()
  await Promise.resolve()
  return {
    context, requests, timers, cleanup,
    edit(next) { value = next; vm.runInContext('changed()', context) },
    persist: (leaving = false) => vm.runInContext(`persist(${leaving})`, context),
    get dirty() { return dirty },
    get status() { return vm.runInContext('status', context) },
    async respond(ok) {
      await Promise.resolve()
      const request = requests.at(-1)
      request.resolve({ ok, json: async () => ({ savedAt: '2026-12-18T00:00:00Z' }) })
    },
  }
}

test('new typing immediately replaces saved feedback and keeps the 1.2 s debounce', async () => {
  const form = await draft()
  form.edit('first')
  assert.equal(form.status, 'unsaved')
  assert.equal([...form.timers.values()][0].delay, 1200)
  assert.equal(form.requests.length, 0)
  const save = form.persist()
  assert.equal(form.status, 'saving')
  form.edit('second')
  assert.equal(form.status, 'unsaved')
  await form.respond(true)
  await save
  assert.equal(form.status, 'unsaved', 'an older save must not show saved feedback for newer typing')
  const latest = form.persist()
  await form.respond(true)
  await latest
  assert.equal(form.status, '')
  form.edit('third')
  assert.equal(form.status, 'unsaved')
  form.edit('second')
  assert.equal(form.status, '', 'reverting to persisted text clears unsaved feedback')
  assert.equal(form.timers.size, 0)
  form.cleanup()
})

test('draft guard covers debounce, failed saves and retry; clears on persistence and unmount', async () => {
  const form = await draft()
  assert.equal(form.dirty, false)
  form.edit('new')
  assert.equal(form.dirty, true)
  assert.equal(form.requests.length, 0)
  let save = form.persist()
  assert.equal(form.persist(), save, 'navigation/Ctrl+S reuse the same pending snapshot')
  assert.equal(form.dirty, true)
  await form.respond(false)
  await save
  assert.equal(form.dirty, true)
  assert.equal(form.timers.size, 1)
  save = form.persist()
  await form.respond(true)
  await save
  assert.equal(form.dirty, false)
  form.edit('another')
  assert.equal(form.dirty, true)
  form.cleanup()
  assert.equal(form.dirty, false)
  assert.equal(form.timers.size, 0)
})

test('an older in-flight save cannot clear the latest edit, including a revert', async () => {
  const form = await draft()
  form.edit('first')
  const first = form.persist()
  form.edit('saved')
  assert.equal(form.dirty, true)
  const latest = form.persist()
  await form.respond(true)
  await first
  assert.equal(form.dirty, true)
  await form.respond(true)
  await latest
  assert.equal(form.dirty, false)
  assert.equal(JSON.parse(form.requests[1].options.body).entries[0][1], 'saved')
  form.cleanup()
})

test('leaving flush uses keepalive; failed discard preserves the guard', async () => {
  const form = await draft()
  form.edit('new')
  const save = form.persist(true)
  await form.respond(false)
  await save
  assert.equal(form.requests[0].options.keepalive, true)
  assert.equal(form.dirty, true)
  assert.equal(form.timers.size, 0)
  const discard = vm.runInContext('discard()', form.context)
  await form.respond(false)
  await discard
  assert.equal(form.dirty, true)
  form.cleanup()
})

class Element {
  attributes = new Map()
  parentElement = null
  style = { setProperty: (key, value) => this.attributes.set(key, value), removeProperty: (key) => this.attributes.delete(key) }
  getAttribute(key) { return this.attributes.get(key) ?? null }
  setAttribute(key, value) { this.attributes.set(key, value) }
  removeAttribute(key) { this.attributes.delete(key) }
  focus() { this.focused = true }
  scrollIntoView() { this.scrolled = true }
  matches() { return false }
  getClientRects() { return [{}] }
}

test('group errors focus the visible section, describe it with the bar and restore attributes', (t) => {
  const previous = { HTMLElement: globalThis.HTMLElement, HTMLDetailsElement: globalThis.HTMLDetailsElement }
  const globals = /** @type {any} */ (globalThis)
  globals.HTMLElement = Element
  globals.HTMLDetailsElement = class extends Element {}
  t.after(() => Object.assign(globalThis, previous))
  for (const [field, selector] of Object.entries({ variants: '#variants', chart: '#size-chart', faq: '.live-faq-page', catalog: '.live-catalog' })) {
    const section = new Element()
    section.parentElement = new globalThis.HTMLDetailsElement()
    const hidden = new Element()
    hidden.matches = () => true
    const form = /** @type {any} */ (new Element())
    form.elements = { namedItem: () => hidden }
    form.closest = () => ({ querySelector: (query) => query === selector ? section : null })
    const clear = focusError(form, field, 'edit-error')
    assert.equal(section.focused, true)
    assert.equal(section.scrolled, true)
    assert.equal(section.getAttribute('aria-describedby'), 'edit-error')
    assert.equal(section.parentElement.open, true)
    assert.equal(hidden.focused, undefined)
    clear()
    assert.equal(section.getAttribute('tabindex'), null)
    assert.equal(section.getAttribute('aria-describedby'), null)
  }
  const form = /** @type {any} */ (new Element())
  form.elements = { namedItem: () => null }
  form.closest = (selector) => selector === '.admin' ? { querySelector: () => null } : form
  focusError(form, 'unknown', 'edit-error')
  assert.equal(form.focused, true)
  const control = new Element()
  control.setAttribute('aria-describedby', 'hint')
  form.elements.namedItem = () => control
  const clear = focusError(form, 'name', 'edit-error')
  assert.equal(control.focused, true)
  assert.equal(control.getAttribute('tabindex'), null, 'native inputs remain in the tab order')
  clear()
  assert.equal(control.getAttribute('aria-describedby'), 'hint')
})

test('bar reservation tracks wrapped border-box height and cleans up after removal', (t) => {
  const previous = { HTMLElement: globalThis.HTMLElement, document: globalThis.document, ResizeObserver: globalThis.ResizeObserver }
  const admin = new Element()
  const html = new Element()
  let measure = () => {}
  let disconnected = false
  const globals = /** @type {any} */ (globalThis)
  globals.HTMLElement = Element
  globals.document = { documentElement: html }
  globals.ResizeObserver = class {
    constructor(fn) { measure = fn }
    observe(_, options) { assert.equal(options.box, 'border-box') }
    disconnect() { disconnected = true }
  }
  t.after(() => Object.assign(globalThis, previous))
  let height = 96
  const bar = /** @type {any} */ ({ closest: () => admin, getBoundingClientRect: () => ({ height }) })
  const action = reserveDraftBar(bar)
  assert.equal(admin.attributes.get('--admin-draft-height'), '96px')
  height = 182
  measure()
  assert.equal(html.attributes.get('--admin-draft-height'), '182px')
  action.destroy()
  assert.equal(admin.attributes.has('--admin-draft-height'), false)
  assert.equal(html.attributes.has('--admin-draft-height'), false)
  assert.equal(disconnected, true)
})

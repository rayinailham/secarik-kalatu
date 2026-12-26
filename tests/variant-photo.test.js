import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import { deriveVariantSizes, filterAndSortVariants } from '../src/lib/variant-filter.js'
import { splitNotes } from '../src/lib/description.js'
import { swipeStep } from '../src/lib/swipe.js'

async function script(name) {
  return (await readFile(new URL(`../src/lib/components/${name}.svelte`, import.meta.url), 'utf8'))
    .match(/<script>([\s\S]*?)<\/script>/)[1].replace(/^import .*$/gm, '')
}

test('variant intent loads and decodes each photo once, never on page load', async () => {
  const images = []
  const context = vm.createContext({
    $props: () => ({ product: { name: 'Book', type: 'cover', sizeChart: null } }),
    $state: (value) => value, $derived: (value) => value, $effect() {}, useScrollMotion() {},
    deriveVariantSizes, filterAndSortVariants, splitNotes, swipeStep,
    Image: class {
      constructor() { images.push(this) }
      decode() { this.decoded = true; return Promise.reject(new Error('offline')) }
    },
  })
  vm.runInContext(await script('ProductDetail'), context)
  assert.equal(images.length, 0)
  vm.runInContext(`
    preloadPhoto({ photo: null })
    preloadPhoto({ photo: 'one.webp' })
    preloadPhoto({ photo: 'one.webp' })
    preloadPhoto({ photo: 'two.webp' })
  `, context)
  assert.deepEqual(images.map((image) => [image.src, image.decoded]), [['one.webp', true], ['two.webp', true]])
  await Promise.resolve() // Rejected decodes are handled, leaving normal preview loading available.
})

test('preview reveals the full photo only after decoding; failure keeps the thumbnail', async () => {
  let resolve = () => {}
  const decoded = new Promise((done) => { resolve = () => done(undefined) })
  const context = vm.createContext({
    $props: () => ({ product: { name: 'Book', type: 'cover' }, variant: { photo: 'one.webp' } }),
    $state: (value) => value, $derived: (value) => value, getContext() {}, onMount() {},
    event: { currentTarget: { decode: () => decoded } },
  })
  vm.runInContext(await script('VariantPreview'), context)
  const showing = vm.runInContext('showPhoto(event)', context)
  assert.equal(vm.runInContext('decodedPhoto', context), null)
  resolve()
  await showing
  assert.equal(vm.runInContext('decodedPhoto', context), 'one.webp')
  context.event = { currentTarget: { decode: () => Promise.reject(new Error('broken photo')) } }
  vm.runInContext('decodedPhoto = null', context)
  await vm.runInContext('showPhoto(event)', context)
  assert.equal(vm.runInContext('decodedPhoto', context), null)
})

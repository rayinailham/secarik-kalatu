import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

const source = (await readFile(new URL('../src/routes/admin/+page.svelte', import.meta.url), 'utf8'))
  .match(/<script>([\s\S]*?)<\/script>/)[1]

test('dashboard counts required work only, including when every missing price is optional', () => {
  const product = { published: true, available: 1, booked: 0, sold: 0, thumb: 'photo.jpg', hasDescription: true, priceText: '' }
  for (const [products, tasks, complete] of [
    [[], 0, 0],
    [[product, { ...product, priceText: '   ' }], 0, 2],
    [[product, { ...product, thumb: null, available: 0, hasDescription: false }], 3, 1],
  ]) {
    const context = vm.createContext({ $props: () => ({ data: { products } }), $derived: (value) => value })
    vm.runInContext(source, context)
    assert.equal(vm.runInContext('taskCount', context), tasks)
    assert.equal(vm.runInContext('complete', context), complete)
    assert.equal(vm.runInContext('lanes.find((lane) => lane.id === "price").optional', context), true)
  }
})

<script>
// Size chart edited as the web table: titles and cells typed in place, columns and rows added,
// moved or removed here, one Simpan for the whole table.
import { tick, untrack } from 'svelte'
import AdminForm from './AdminForm.svelte'
import EditorSave from './EditorSave.svelte'
import { chartColumns, chartLimits } from '$lib/size-chart'

/** @type {{ chart: { columns: string[], rows: string[][] } | null, form?: import('./context').Feedback | null }} */
const { chart, form } = $props()
let revision = $state(0)
/** @type {typeof form} */
let dismissed = $state(null)
let nextId = 0
const start = () => {
  const columns = chart?.columns.length ? [...chart.columns] : [...chartColumns]
  return { columns, rows: (chart?.rows ?? []).map((cells) => ({ id: nextId++, cells: columns.map((_, index) => cells[index] ?? '') })) }
}
let table = $state(untrack(start))
const json = $derived(JSON.stringify({ columns: table.columns, rows: table.rows.map((row) => row.cells) }))
const message = $derived(form !== dismissed && form?.source === 'chart' && 'message' in form ? form.message : undefined)
/** @type {HTMLDivElement | undefined} */
let grid = $state()

async function changed() {
  await tick()
  grid?.closest('form')?.dispatchEvent(new Event('input', { bubbles: true }))
}

/** @param {string} selector */
async function focus(selector) {
  await changed()
  const input = grid?.querySelector(selector)
  if (input instanceof HTMLInputElement) input.focus()
}

function addColumn() {
  if (table.columns.length >= chartLimits.columns) return
  table.columns.push('')
  for (const row of table.rows) row.cells.push('')
  focus(`[data-col="${table.columns.length - 1}"]`)
}

/** @param {number} index */
function removeColumn(index) {
  table.columns.splice(index, 1)
  for (const row of table.rows) row.cells.splice(index, 1)
  changed()
}

/** @param {number} index @param {number} offset */
function moveColumn(index, offset) {
  const swap = (/** @type {string[]} */ list) => { [list[index], list[index + offset]] = [list[index + offset], list[index]] }
  swap(table.columns)
  for (const row of table.rows) swap(row.cells)
  changed()
}

function addRow() {
  if (table.rows.length >= chartLimits.rows) return
  table.rows.push({ id: nextId++, cells: table.columns.map(() => '') })
  focus(`[data-row="${table.rows.length - 1}"]`)
}

/** @param {number} index @param {number} offset */
function moveRow(index, offset) {
  const [row] = table.rows.splice(index, 1)
  table.rows.splice(index + offset, 0, row)
  changed()
}

/** @param {number} index */
function removeRow(index) {
  table.rows.splice(index, 1)
  changed()
}

function cancel() {
  dismissed = form
  table = start()
  revision++
}
</script>

{#key revision}
  <AdminForm action="?/chartSave" source="chart" errorId="chart-error" form={form === dismissed ? null : form} track>
    {#snippet children(pending, _field, _feedback, dirty)}
      <input type="hidden" name="chart" value={json} />
      <div class="live-table-scroll">
        <div bind:this={grid} class="live-table" style={`--cols: ${table.columns.length}`} role="group" aria-label="Size chart">
          <div class="live-table-row is-head">
            {#each table.columns as _, col (col)}
              <div class="live-table-cell">
                <input data-col={col} bind:value={table.columns[col]} maxlength={chartLimits.cell} placeholder="Judul kolom" aria-label={`Judul kolom ${col + 1}`} oninput={changed} />
                <span class="live-cell-tools" role="group" aria-label={`Atur kolom ${col + 1}`}>
                  <button type="button" class="admin-button" onpointerdown={(event) => event.preventDefault()} disabled={pending || !col} aria-label={`Geser kolom ${col + 1} ke kiri`} onclick={() => moveColumn(col, -1)}>‹</button>
                  <button type="button" class="admin-button" onpointerdown={(event) => event.preventDefault()} disabled={pending || col === table.columns.length - 1} aria-label={`Geser kolom ${col + 1} ke kanan`} onclick={() => moveColumn(col, 1)}>›</button>
                  <button type="button" class="admin-button danger" onpointerdown={(event) => event.preventDefault()} disabled={pending || table.columns.length < 2} aria-label={`Hapus kolom ${col + 1}`} onclick={() => removeColumn(col)}>×</button>
                </span>
              </div>
            {/each}
            <div class="live-table-side">
              <button type="button" class="admin-button" disabled={pending || table.columns.length >= chartLimits.columns} onclick={addColumn}>+ Kolom</button>
            </div>
          </div>
          {#each table.rows as row, index (row.id)}
            <div class="live-table-row">
              {#each row.cells as _, col (col)}
                <div class="live-table-cell">
                  <input data-row={index} bind:value={row.cells[col]} maxlength={chartLimits.cell} placeholder="–" aria-label={`${table.columns[col] || `Kolom ${col + 1}`}, baris ${index + 1}`} oninput={changed} />
                </div>
              {/each}
              <div class="live-table-side" role="group" aria-label={`Atur baris ${index + 1}`}>
                <button type="button" class="admin-button" disabled={pending || !index} aria-label={`Naikkan baris ${index + 1}`} onclick={() => moveRow(index, -1)}><span class="admin-symbol" aria-hidden="true">↑</span></button>
                <button type="button" class="admin-button" disabled={pending || index === table.rows.length - 1} aria-label={`Turunkan baris ${index + 1}`} onclick={() => moveRow(index, 1)}><span class="admin-symbol" aria-hidden="true">↓</span></button>
                <button type="button" class="admin-button danger" disabled={pending} aria-label={`Hapus baris ${index + 1}`} onclick={() => removeRow(index)}>Hapus</button>
              </div>
            </div>
          {/each}
        </div>
      </div>
      <button type="button" class="admin-button live-add" disabled={pending || table.rows.length >= chartLimits.rows} onclick={addRow}>+ Tambah baris</button>
      <EditorSave {pending} {dirty} {message} oncancel={cancel} />
    {/snippet}
  </AdminForm>
{/key}

<style>
.live-table-scroll { margin-top: 20px; overflow-x: auto; padding-bottom: 4px; }
.live-table { display: grid; min-width: calc(var(--cols) * 120px + 190px); }
.live-table-row { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)) 190px; align-items: stretch; }
.live-table-cell { position: relative; display: flex; margin: -1px 0 0 -1px; border: 1px solid var(--line); background: #fff; }
.live-table-row:not(.is-head) .live-table-cell:first-child, .is-head .live-table-cell { background: var(--bg-soft); }
.live-table-cell input { flex: 1; min-width: 0; padding: 14px 8px !important; text-align: center !important; border-color: transparent !important; border-radius: 0 !important; }
.live-table-cell input:focus { border-color: var(--admin-copper) !important; }
.live-table-side { display: flex; align-items: center; gap: 4px; padding-inline: 8px; font: 14px var(--admin-font); }
.live-table-side .admin-button, .live-cell-tools .admin-button { min-height: 36px; min-width: 36px; padding: 4px 9px; }
/* column tools float under the focused title so showing them never moves the table */
.live-cell-tools { display: none; position: absolute; z-index: 2; left: 50%; top: calc(100% + 4px); translate: -50% 0; gap: 4px; padding: 4px; background: #fff; border: 1px solid var(--admin-line); border-radius: 8px; box-shadow: 0 4px 14px #2525281a; font: 14px var(--admin-font); }
.live-table-cell:focus-within .live-cell-tools { display: flex; }
</style>

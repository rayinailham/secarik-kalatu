<script>
import { storefrontImages } from '$lib/data/storefront'
import { invalidateAll } from '$app/navigation'
import { useAdmin } from './context'
import { cropView } from '$lib/crop'

/** @type {{ product?: string, variant?: string, kind?: keyof typeof storefrontImages, label: string }} */
const { product, variant, kind, label } = $props()
const admin = useAdmin()
const uid = $props.id()
let busy = $state(false)
let progress = $state('')
let failure = $state('')
let filename = $state('')
let dragOver = $state(false)
/** @type {HTMLInputElement} */
let picker
/** @type {HTMLDialogElement} */
let cropper
/** @type {{ url: string, img: ImageBitmap | HTMLImageElement, name: string, resolve: (value: HTMLCanvasElement | 'full' | null) => void } | null} */
let crop = $state(null)
let zoom = $state(1)
let panX = $state(0)
let panY = $state(0)
let frameWidth = $state(300)
const frameHeight = $derived(frameWidth * 4 / 3)
const view = $derived(crop ? cropView(crop.img.width, crop.img.height, frameWidth, frameHeight, zoom, panX, panY) : null)
/** @type {{ id: number, x: number, y: number, panX: number, panY: number } | null} */
let drag = null

/** Photos for the catalog are cropped to the web's 3:4 frame first. Resolves null when the file is skipped.
 * @param {File} file @param {ImageBitmap | HTMLImageElement} img @returns {Promise<HTMLCanvasElement | 'full' | null>} */
function askCrop(file, img) {
  zoom = 1
  panX = panY = 0
  return new Promise((resolve) => {
    crop = { url: URL.createObjectURL(file), img, name: file.name, resolve }
    cropper.showModal()
  })
}

/** @param {HTMLCanvasElement | 'full' | null} value */
function closeCrop(value) {
  if (!crop) return
  const { url, resolve } = crop
  crop = null
  if (cropper.open) cropper.close()
  URL.revokeObjectURL(url)
  resolve(value)
}

function applyCrop() {
  if (!crop || !view) return
  const fit = Math.min(1, 2400 / view.sh)
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(view.sw * fit))
  canvas.height = Math.max(1, Math.round(view.sh * fit))
  canvas.getContext('2d')?.drawImage(crop.img, view.sx, view.sy, view.sw, view.sh, 0, 0, canvas.width, canvas.height)
  closeCrop(canvas)
}

/** @param {number} dx @param {number} dy */
function pan(dx, dy) {
  if (!view) return
  const next = cropView(crop?.img.width ?? 1, crop?.img.height ?? 1, frameWidth, frameHeight, zoom, view.x + dx, view.y + dy)
  panX = next.x
  panY = next.y
}

/** @param {ImageBitmap | HTMLImageElement | HTMLCanvasElement} source @param {number} max @param {boolean} [exact] @param {number} [cropHeight] */
async function resize(source, max, exact = false, cropHeight = 0) {
  const scale = exact ? max / source.width : Math.min(1, max / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(source.width * scale))
  canvas.height = cropHeight || Math.max(1, Math.round(source.height * scale))
  if (canvas.height > 8192) throw new Error('Foto terlalu tinggi untuk ukuran ini.')
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Foto tidak bisa diproses.')
  if (cropHeight) {
    const cropScale = Math.max(canvas.width / source.width, canvas.height / source.height)
    const width = source.width * cropScale
    const height = source.height * cropScale
    context.drawImage(source, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height)
  } else {
    context.drawImage(source, 0, 0, canvas.width, canvas.height)
  }
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82))
  if (!(blob instanceof Blob) || blob.type !== 'image/webp' || blob.size > 5 * 1024 * 1024) {
    throw new Error('Foto WebP melebihi 5 MB atau tidak didukung perangkat ini.')
  }
  return { blob, width: canvas.width, height: canvas.height }
}

/** @param {File} file */
async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try { return await createImageBitmap(file) } catch { /* Try the browser image decoder. */ }
  }
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = objectUrl
    await img.decode()
    return img
  } catch {
    throw new Error('Foto ini tidak bisa dibuka. Coba JPEG, PNG, atau WebP.')
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** @param {Record<string, unknown>} payload */
async function requestUpload(payload) {
  const response = await fetch('/admin/api/upload', {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message ?? (response.status === 401 ? 'Sesi berakhir. Masuk lagi.' : 'Unggahan gagal. Coba lagi.'))
  return result
}

/** @param {string} url @param {Blob} blob @param {number} index @param {number} total */
function send(url, blob, index, total) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.timeout = 90000
    xhr.setRequestHeader('Content-Type', 'image/webp')
    xhr.setRequestHeader('Cache-Control', 'max-age=31536000')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress = `Mengunggah foto ${filename} · ${Math.round((index + event.loaded / event.total) / total * 100)}%`
    }
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve(undefined) : reject(new Error('Foto gagal diunggah. Coba lagi.'))
    xhr.onerror = xhr.ontimeout = () => reject(new Error('Koneksi terputus saat mengunggah. Coba lagi.'))
    xhr.send(blob)
  })
}

/** @param {File} file @returns {Promise<boolean>} false when the owner skipped the file in the crop step */
async function upload(file) {
  const img = await decode(file)
  let images
  try {
    if (kind) {
      images = await Promise.all(storefrontImages[kind].map((width) => resize(img, width, true, kind === 'og' ? 630 : 0)))
    } else {
      progress = `Atur potongan ${file.name}…`
      const picked = await askCrop(file, img)
      if (!picked) return false
      progress = `Menyiapkan ${file.name}…`
      const source = picked === 'full' ? img : picked
      images = [await resize(source, 1600), await resize(source, 480)]
    }
  } finally {
    if ('close' in img) img.close()
  }
  const { ticket, uploads } = await requestUpload(kind
    ? { step: 'prepare', kind, dimensions: images.map(({ width, height }) => ({ width, height })) }
    : { step: 'prepare', product, variant, width: images[0].width, height: images[0].height })
  try {
    for (const [index, image] of images.entries()) await send(uploads[index], image.blob, index, images.length)
    progress = `Menyimpan ${filename}…`
    await requestUpload({ step: 'finish', ticket })
  } catch (cause) {
    const result = await requestUpload({ step: 'cancel', ticket }).catch(() => null)
    if (!result?.saved) throw cause
  }
  return true
}

/** @param {File[]} files */
async function selected(files) {
  if (!files.length || busy) return
  busy = true
  failure = ''
  let saved = 0
  admin.dirty(picker, true)
  try {
    for (const [index, file] of files.entries()) {
      filename = file.name
      progress = `Menyiapkan ${filename} (${index + 1}/${files.length})…`
      try {
        if (await upload(file)) saved++
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : 'Unggahan gagal.'
        failure = [failure, `${file.name}: ${message}`].filter(Boolean).join('\n')
      }
    }
    if (saved) {
      await invalidateAll()
      admin.saved()
    }
  } finally {
    picker.value = ''
    progress = ''
    busy = false
    admin.dirty(picker, false)
  }
}
</script>

<div class="admin-stack" aria-busy={busy}>
  <label class="upload-picker" class:drop-zone={!variant && !kind} class:drag-over={dragOver}
    ondragover={(event) => {
      if (!variant && !kind && !busy && event.dataTransfer?.types.includes('Files')) {
        event.preventDefault()
        dragOver = true
      }
    }} ondragleave={() => dragOver = false}
    ondrop={(event) => {
      if (!dragOver) return
      event.preventDefault()
      dragOver = false
      selected(Array.from(event.dataTransfer?.files ?? []))
    }}>
    <input bind:this={picker} class="visually-hidden" type="file" accept="image/*" multiple={!variant && !kind} disabled={busy} onchange={(event) => selected(Array.from(event.currentTarget.files ?? []))} />
    <span class="admin-button">{label}</span>
    {#if kind === 'og'}<small>Gunakan gambar 1200 × 630 px. Gambar dipotong dari tengah.</small>
    {:else if kind === 'hero'}<small>Pilih foto selebar 2560 px agar tetap tajam di layar besar.</small>
    {:else if !variant && !kind}<small><span class="desktop-hint">Seret foto ke sini atau</span> pilih dari perangkat.</small>{/if}
  </label>
  <div role="status">{progress}{#if busy} <span class="admin-spinner" aria-hidden="true"></span>{/if}</div>
  {#if failure}<p class="field-error upload-error" role="alert">{failure}</p>{/if}
</div>

<dialog bind:this={cropper} class="crop-dialog" aria-labelledby={`${uid}-crop`} oncancel={(event) => { event.preventDefault(); closeCrop(null) }}>
  {#if crop && view}
    <h2 id={`${uid}-crop`}>Atur foto</h2>
    <p class="muted">Geser foto untuk memilih bagian yang tampil, besarkan dengan penggeser. Bingkai ini sama dengan foto di web (3:4).</p>
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div class="crop-frame" bind:clientWidth={frameWidth} style={`height: ${frameHeight}px`} tabindex="0" role="application" aria-label={`Potongan ${crop.name}. Panah untuk menggeser, plus dan minus untuk membesarkan.`}
      onpointerdown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); drag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX: view?.x ?? 0, panY: view?.y ?? 0 } }}
      onpointermove={(event) => { if (drag?.id === event.pointerId) { panX = drag.panX + event.clientX - drag.x; panY = drag.panY + event.clientY - drag.y } }}
      onpointerup={() => { drag = null; pan(0, 0) }} onpointercancel={() => { drag = null; pan(0, 0) }}
      onkeydown={(event) => {
        const step = event.shiftKey ? 40 : 10
        const moves = /** @type {Record<string, [number, number]>} */ ({ ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] })
        if (moves[event.key]) { event.preventDefault(); pan(...moves[event.key]) }
        else if (event.key === '+' || event.key === '=') { zoom = Math.min(3, zoom + 0.1); pan(0, 0) }
        else if (event.key === '-') { zoom = Math.max(1, zoom - 0.1); pan(0, 0) }
      }}>
      <img src={crop.url} alt="" draggable="false" style={`width: ${crop.img.width * view.scale}px; height: ${crop.img.height * view.scale}px; translate: calc(-50% + ${view.x}px) calc(-50% + ${view.y}px)`} />
    </div>
    <label class="crop-zoom">Besarkan <input type="range" min="1" max="3" step="0.01" bind:value={zoom} oninput={() => pan(0, 0)} /></label>
    <div class="admin-actions">
      <button type="button" class="admin-button primary" onclick={applyCrop}>Pakai potongan ini</button>
      <button type="button" class="admin-button" onclick={() => closeCrop('full')}>Tanpa dipotong</button>
      <button type="button" class="admin-button" onclick={() => closeCrop(null)}>Lewati foto ini</button>
    </div>
  {/if}
</dialog>
<style>
.crop-dialog { width: min(420px, calc(100vw - 32px)); padding: 20px; border: 0; border-radius: 12px; box-shadow: 0 20px 60px #25252840; }
.crop-dialog::backdrop { background: #25252880; }
.crop-dialog h2 { margin: 0 0 4px; font-size: 18px; }
.crop-dialog p { margin: 0 0 12px; font-size: 14px; }
.crop-frame { position: relative; width: 100%; overflow: hidden; background: var(--admin-paper); cursor: grab; touch-action: none; user-select: none; border-radius: 4px; }
.crop-frame:active { cursor: grabbing; }
.crop-frame:focus-visible { outline: 2px solid var(--admin-copper); outline-offset: 3px; }
.crop-frame img { position: absolute; left: 50%; top: 50%; max-width: none; pointer-events: none; }
.crop-zoom { display: flex; align-items: center; gap: 10px; margin: 12px 0; font-size: 14px; }
.crop-zoom input { flex: 1; accent-color: var(--admin-copper); }
.upload-error { white-space: pre-line; }
.admin-stack { gap: 4px; }
.upload-picker { justify-items: start; cursor: pointer; }
.upload-picker:has(:disabled) { cursor: default; opacity: .6; }
input:focus-visible + span { outline: 2px solid var(--admin-copper); outline-offset: 3px; }
[role=status]:empty { display: none; }
.desktop-hint { display: none; }
@media (hover: hover) and (pointer: fine) {
  .drop-zone { padding: 16px; border: 1px dashed var(--admin-field); border-radius: 8px; background: var(--admin-paper); }
  .drop-zone.drag-over { outline: 2px solid var(--admin-copper); }
  .desktop-hint { display: inline; }
}
</style>

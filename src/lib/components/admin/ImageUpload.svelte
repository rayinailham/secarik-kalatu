<script>
import { invalidateAll } from '$app/navigation'
import { useAdmin } from './context'

/** @type {{ product: string, variant?: string, label: string }} */
const { product, variant, label } = $props()
const admin = useAdmin()
let busy = $state(false)
let progress = $state('')
let failure = $state('')
let count = $state(0)

/** @param {ImageBitmap | HTMLImageElement} source @param {number} max */
async function resize(source, max) {
  const scale = Math.min(1, max / Math.max(source.width, source.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(source.width * scale))
  canvas.height = Math.max(1, Math.round(source.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Foto tidak bisa diproses.')
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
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

/** @param {string} url @param {Blob} blob */
function send(url, blob) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.timeout = 90000
    xhr.setRequestHeader('Content-Type', 'image/webp')
    xhr.setRequestHeader('Cache-Control', 'max-age=31536000')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) progress = `Mengunggah foto ${count} · ${Math.round(event.loaded / event.total * 100)}%`
    }
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve(undefined) : reject(new Error('Foto gagal diunggah. Coba lagi.'))
    xhr.onerror = xhr.ontimeout = () => reject(new Error('Koneksi terputus saat mengunggah. Coba lagi.'))
    xhr.send(blob)
  })
}

/** @param {File} file */
async function upload(file) {
  const img = await decode(file)
  let full, thumb
  try {
    full = await resize(img, 1600)
    thumb = await resize(img, 480)
  } finally {
    if ('close' in img) img.close()
  }
  const { ticket, uploads } = await requestUpload({ step: 'prepare', product, variant, width: full.width, height: full.height })
  try {
    await send(uploads[0], full.blob)
    await send(uploads[1], thumb.blob)
    progress = 'Menyimpan foto…'
    await requestUpload({ step: 'finish', ticket })
  } catch (cause) {
    const result = await requestUpload({ step: 'cancel', ticket }).catch(() => null)
    if (!result?.saved) throw cause
  }
}

/** @param {Event & { currentTarget: HTMLInputElement }} event */
async function selected(event) {
  const input = event.currentTarget
  const files = Array.from(input.files ?? [])
  if (!files.length || busy) return
  busy = true
  failure = ''
  let saved = 0
  admin.dirty(input, true)
  try {
    for (const [index, file] of files.entries()) {
      count = index + 1
      progress = `Menyiapkan foto ${count} dari ${files.length}…`
      try {
        await upload(file)
        saved++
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
    input.value = ''
    progress = ''
    busy = false
    admin.dirty(input, false)
  }
}
</script>

<div class="admin-stack" aria-busy={busy}>
  <label class="upload-picker">
    <input class="visually-hidden" type="file" accept="image/*" multiple={!variant} disabled={busy} onchange={selected} />
    <span class="admin-button">{label}</span>
    <small>Pilih dari galeri atau kamera.</small>
  </label>
  <div role="status">{progress}{#if busy} <span class="admin-spinner" aria-hidden="true"></span>{/if}</div>
  {#if failure}<p class="field-error upload-error" role="alert">{failure}</p>{/if}
</div>
<style>
.upload-error { white-space: pre-line; }
.admin-stack { gap: 4px; }
.upload-picker { justify-items: start; cursor: pointer; }
.upload-picker:has(:disabled) { cursor: default; opacity: .6; }
input:focus-visible + span { outline: 2px solid var(--admin-copper); outline-offset: 3px; }
[role=status]:empty { display: none; }
</style>

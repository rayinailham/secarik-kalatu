<script>
// Direct-to-storage photo & video uploader/editor for How To Order inside FAQ admin.
// Staged files upload straight to Supabase Storage via signed URLs (never through Vercel);
// only signed tickets and metadata stay in the FAQ draft until Publikasikan.
import { onDestroy } from 'svelte'
import {
  GUIDE_MEDIA_ACCEPT,
  GUIDE_MEDIA_CAPTION_MAX,
  GUIDE_MEDIA_MAX_ITEMS,
  formatMediaBytes,
  validateGuideMediaFile,
} from '$lib/faq-media'
import { useAdmin } from './context'

/** @typedef {import('$lib/faq-media').EditableGuideMedia} EditableGuideMedia */
/** @type {{ items?: EditableGuideMedia[], disabled?: boolean }} */
let { items = $bindable([]), disabled = false } = $props()

const admin = useAdmin()
const uid = $props.id()
let busy = $state(false)
let progress = $state('')
let cancelledNote = $state('')
let failure = $state('')
let dragOver = $state(false)
/** @type {HTMLInputElement | undefined} */
let picker
/** @type {XMLHttpRequest | null} */
let activeXhr = $state(null)
let abortedByUser = false
/** @type {Set<string>} */
const objectUrls = new Set()

onDestroy(() => {
  abortedByUser = true
  activeXhr?.abort()
  if (picker) admin.dirty(picker, false)
  for (const url of objectUrls) URL.revokeObjectURL(url)
  objectUrls.clear()
})

/** @param {File} file */
async function readImageDimensions(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file)
      const dims = { width: bitmap.width, height: bitmap.height }
      bitmap.close()
      return dims
    } catch {
      // Fall back to <img> decode below.
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    return { width: img.naturalWidth || null, height: img.naturalHeight || null }
  } catch {
    throw new Error('Foto ini tidak bisa dibuka. Coba JPEG, PNG, atau WebP.')
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** @param {File} file @returns {Promise<{ width: number | null, height: number | null }>} */
function readVideoDimensions(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    let settled = false
    const finish = (/** @type {{ width: number | null, height: number | null }} */ dims) => {
      if (settled) return
      settled = true
      clearTimeout(timeout)
      video.removeAttribute('src')
      video.load()
      URL.revokeObjectURL(url)
      resolve(dims)
    }
    const timeout = window.setTimeout(() => finish({ width: null, height: null }), 2000)
    video.onloadedmetadata = () => {
      const w = Number.isInteger(video.videoWidth) && video.videoWidth > 0 ? video.videoWidth : null
      const h = Number.isInteger(video.videoHeight) && video.videoHeight > 0 ? video.videoHeight : null
      finish({ width: w && h ? w : null, height: w && h ? h : null })
    }
    video.onerror = () => finish({ width: null, height: null })
    video.src = url
  })
}

/** @param {{ mime: string, size: number, width: number | null, height: number | null }} spec */
async function requestUploadTicket(spec) {
  const response = await fetch('/admin/api/faq-media', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(spec),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(result.message ?? (response.status === 401 ? 'Sesi berakhir. Masuk lagi.' : 'Media gagal disiapkan. Coba lagi.'))
  }
  return /** @type {{ id: string, ticket: string, uploadUrl: string, kind: 'image' | 'video', mime: import('$lib/faq-media').GuideMediaMime, size: number, width: number | null, height: number | null }} */ (result)
}

/** @param {string} url @param {File} file @param {string} mime @param {(percent: number) => void} onProgress */
function putDirect(url, file, mime, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    activeXhr = xhr
    xhr.open('PUT', url)
    xhr.timeout = 5 * 60 * 1000
    xhr.setRequestHeader('Content-Type', mime)
    xhr.setRequestHeader('Cache-Control', 'max-age=31536000')
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)))
      }
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(undefined)
      else reject(new Error('Media gagal diunggah ke penyimpanan. Coba lagi.'))
    }
    xhr.onerror = xhr.ontimeout = () => reject(new Error('Koneksi terputus saat mengunggah. Coba lagi.'))
    xhr.onabort = () => reject(new Error('ABORTED'))
    xhr.onloadend = () => { if (activeXhr === xhr) activeXhr = null }
    xhr.send(file)
  })
}

/** @param {File} file @param {number} index @param {number} total */
async function uploadOne(file, index, total) {
  const check = validateGuideMediaFile(file)
  if (check.ok === false) throw new Error(check.message)

  progress = `Memeriksa ${file.name} (${index + 1}/${total})…`
  const dims = check.kind === 'image'
    ? await readImageDimensions(file)
    : await readVideoDimensions(file)
  if (abortedByUser) throw new Error('ABORTED')

  progress = `Menyiapkan ${file.name}…`
  const signed = await requestUploadTicket({
    mime: check.mime,
    size: check.size,
    width: dims.width,
    height: dims.height,
  })
  if (abortedByUser) throw new Error('ABORTED')

  progress = `Mengunggah ${file.name} (0%)…`
  await putDirect(signed.uploadUrl, file, signed.mime, (percent) => {
    progress = `Mengunggah ${file.name} (${percent}%)…`
  })
  if (abortedByUser) throw new Error('ABORTED')

  const previewUrl = URL.createObjectURL(file)
  objectUrls.add(previewUrl)
  items.push({
    id: signed.id,
    ticket: signed.ticket,
    kind: signed.kind,
    path: '',
    mime: signed.mime,
    size: signed.size,
    caption: '',
    width: signed.width,
    height: signed.height,
    url: previewUrl,
  })
}

/** @param {File[]} files */
async function selected(files) {
  if (!files.length || busy || disabled) return
  const input = picker
  if (!input) return

  const slots = GUIDE_MEDIA_MAX_ITEMS - items.length
  if (slots <= 0) {
    failure = `Maksimal ${GUIDE_MEDIA_MAX_ITEMS} media per panduan.`
    input.value = ''
    return
  }

  const batch = files.slice(0, slots)
  const skippedCount = files.length - batch.length
  busy = true
  abortedByUser = false
  failure = skippedCount > 0 ? `Hanya ${slots} berkas pertama diproses (maksimal ${GUIDE_MEDIA_MAX_ITEMS} media).` : ''
  cancelledNote = ''
  admin.dirty(input, true)

  try {
    for (const [index, file] of batch.entries()) {
      if (abortedByUser) break
      try {
        await uploadOne(file, index, batch.length)
      } catch (cause) {
        if (cause instanceof Error && cause.message === 'ABORTED') {
          cancelledNote = 'Unggahan dibatalkan.'
          break
        }
        const message = cause instanceof Error ? cause.message : 'Media gagal diproses.'
        failure = [failure, `${file.name}: ${message}`].filter(Boolean).join('\n')
      }
    }
  } finally {
    activeXhr = null
    input.value = ''
    progress = ''
    busy = false
    admin.dirty(input, false)
  }
}

function cancelUpload() {
  if (!busy || !activeXhr) return
  abortedByUser = true
  activeXhr.abort()
}

/** @param {number} index @param {number} offset */
function move(index, offset) {
  const next = index + offset
  if (next < 0 || next >= items.length) return
  const [item] = items.splice(index, 1)
  items.splice(next, 0, item)
}

/** @param {number} index */
function remove(index) {
  const [removed] = items.splice(index, 1)
  if (removed?.url && objectUrls.has(removed.url)) {
    URL.revokeObjectURL(removed.url)
    objectUrls.delete(removed.url)
  }
}
</script>

<section class="guide-editor" aria-labelledby={`${uid}-heading`} aria-busy={busy}>
  <div class="guide-editor__head">
    <h3 id={`${uid}-heading`}>Foto &amp; video panduan</h3>
    <span class="guide-editor__count">{items.length}/{GUIDE_MEDIA_MAX_ITEMS}</span>
  </div>

  <label
    class="upload-picker guide-editor__drop"
    class:drag-over={dragOver}
    ondragover={(event) => {
      if (!busy && !disabled && items.length < GUIDE_MEDIA_MAX_ITEMS && event.dataTransfer?.types.includes('Files')) {
        event.preventDefault()
        dragOver = true
      }
    }}
    ondragleave={() => dragOver = false}
    ondrop={(event) => {
      if (!dragOver) return
      event.preventDefault()
      dragOver = false
      selected(Array.from(event.dataTransfer?.files ?? []))
    }}
  >
    <input
      bind:this={picker}
      class="visually-hidden"
      type="file"
      accept={GUIDE_MEDIA_ACCEPT}
      multiple
      disabled={busy || disabled || items.length >= GUIDE_MEDIA_MAX_ITEMS}
      onchange={(event) => selected(Array.from(event.currentTarget.files ?? []))}
    />
    <span class="admin-button">+ Tambah foto / video</span>
    <small>
      <span class="desktop-hint">Seret berkas ke sini atau pilih. </span> Foto JPEG/PNG/WebP maks. 5 MB · Video MP4/WebM maks. 20 MB.
    </small>
  </label>
  <p class="live-note">Jika video memuat instruksi lisan, cantumkan langkahnya juga di teks panduan.</p>

  <div class="guide-editor__status" role="status" aria-live="polite">
    {#if progress}
      <span>{progress} <span class="admin-spinner" aria-hidden="true"></span></span>
      {#if activeXhr}
        <button type="button" class="admin-button guide-editor__cancel" onclick={cancelUpload}>Batalkan</button>
      {/if}
    {:else if cancelledNote}
      <span>{cancelledNote}</span>
    {/if}
  </div>

  {#if failure}
    <div class="guide-editor__error" role="alert">
      <p class="field-error">{failure}</p>
      <button type="button" class="admin-button" onclick={() => failure = ''}>Tutup</button>
    </div>
  {/if}

  {#if items.length}
    <ol class="guide-editor__list" aria-label="Daftar media panduan">
      {#each items as item, index (item.id)}
        {@const label = item.caption.trim() || `${item.kind === 'video' ? 'video' : 'foto'} ${index + 1}`}
        <li class="guide-editor__card">
          <div class="guide-editor__preview">
            {#if item.url}
              {#if item.kind === 'video'}
                <!-- svelte-ignore a11y_media_has_caption (admin preview; instructions also appear in the guide text) -->
                <video
                  src={item.url}
                  controls
                  preload="metadata"
                  playsinline
                  width={item.width ?? undefined}
                  height={item.height ?? undefined}
                ></video>
              {:else}
                <img
                  src={item.url}
                  alt={item.caption.trim() || `Pratinjau foto panduan ${index + 1}`}
                  width={item.width ?? undefined}
                  height={item.height ?? undefined}
                  loading="lazy"
                />
              {/if}
            {:else}
              <div class="guide-editor__missing">Pratinjau tidak tersedia</div>
            {/if}
          </div>

          <div class="guide-editor__body">
            <div class="guide-editor__meta">
              <span class="guide-editor__badge">{item.kind === 'video' ? 'Video' : 'Foto'} · {formatMediaBytes(item.size)}</span>
              {#if item.width && item.height}
                <span class="muted">{item.width} × {item.height}</span>
              {/if}
              {#if item.ticket}
                <span class="guide-editor__staged">Belum dipublikasikan</span>
              {/if}
            </div>

            <label class="guide-editor__caption">
              <span class="visually-hidden">Keterangan media {index + 1}</span>
              <input
                type="text"
                maxlength={GUIDE_MEDIA_CAPTION_MAX}
                bind:value={item.caption}
                {disabled}
                placeholder="Keterangan singkat (opsional)…"
                aria-label={`Keterangan media ${index + 1}`}
              />
            </label>

            <div class="guide-editor__actions" role="group" aria-label={`Atur ${label}`}>
              <button
                type="button"
                class="admin-button"
                disabled={disabled || index === 0}
                aria-label={`Naikkan ${label}`}
                onclick={() => move(index, -1)}
              ><span class="admin-symbol" aria-hidden="true">↑</span></button>
              <button
                type="button"
                class="admin-button"
                disabled={disabled || index === items.length - 1}
                aria-label={`Turunkan ${label}`}
                onclick={() => move(index, 1)}
              ><span class="admin-symbol" aria-hidden="true">↓</span></button>
              <button
                type="button"
                class="admin-button danger"
                {disabled}
                aria-label={`Hapus ${label}`}
                onclick={() => remove(index)}
              >Hapus</button>
            </div>
          </div>
        </li>
      {/each}
    </ol>
  {/if}
</section>

<style>
.guide-editor {
  display: grid;
  gap: 12px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--admin-line);
  font: 14px/1.5 var(--admin-font);
  color: var(--admin-ink);
}
.guide-editor__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.guide-editor__head h3 {
  margin: 0;
  font-size: 14px;
  font-weight: 650;
  font-family: var(--admin-font);
}
.guide-editor__count {
  font-size: 13px;
  color: var(--admin-muted);
}
.guide-editor__drop {
  display: grid;
  justify-items: start;
  gap: 6px;
  cursor: pointer;
}
.guide-editor__drop:has(:disabled) {
  cursor: default;
  opacity: 0.6;
}
.guide-editor__drop small {
  color: var(--admin-muted);
  font-size: 13px;
}
.guide-editor input[type='file']:focus-visible + span {
  outline: 2px solid var(--admin-copper);
  outline-offset: 3px;
}
.guide-editor__status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  color: var(--admin-muted);
}
.guide-editor__status:empty {
  display: none;
}
.guide-editor__cancel {
  min-height: 36px;
  padding: 4px 10px;
}
.guide-editor__error {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #e7c2c0;
  border-radius: 6px;
  background: #fdf4f4;
}
.guide-editor__error p {
  white-space: pre-line;
  margin: 0;
}
.guide-editor__error button {
  min-height: 36px;
  padding: 4px 10px;
}
.guide-editor__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 12px;
}
.guide-editor__card {
  display: grid;
  grid-template-columns: 150px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
  padding: 12px;
  border: 1px solid var(--admin-line);
  border-radius: 8px;
  background: var(--admin-paper);
}
.guide-editor__preview {
  background: #fff;
  border: 1px solid var(--admin-line);
  border-radius: 6px;
  overflow: hidden;
}
.guide-editor__preview :is(img, video) {
  display: block;
  width: 100%;
  max-height: 180px;
  height: auto;
  object-fit: contain;
  background: var(--bg-soft);
}
.guide-editor__missing {
  display: grid;
  place-items: center;
  min-height: 96px;
  padding: 8px;
  text-align: center;
  font-size: 12px;
  color: var(--admin-muted);
}
.guide-editor__body {
  display: grid;
  gap: 8px;
  min-width: 0;
}
.guide-editor__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  font-size: 12px;
}
.guide-editor__badge {
  padding: 1px 7px;
  border-radius: 4px;
  background: #fff;
  border: 1px solid var(--admin-line);
  font-weight: 600;
}
.guide-editor__staged {
  color: var(--admin-copper);
  font-weight: 600;
}
.guide-editor__caption input {
  width: 100%;
  min-height: 40px;
  padding: 7px 10px;
  border: 1px solid var(--admin-field);
  border-radius: 6px;
  background: #fff;
  color: var(--admin-ink);
  font: 400 14px/1.4 var(--admin-font);
}
.guide-editor__caption input::placeholder {
  color: var(--admin-muted);
  font-style: normal;
}
.guide-editor__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.guide-editor__actions :global(.admin-button) {
  min-height: 36px;
  min-width: 36px;
  padding: 4px 9px;
}
.desktop-hint {
  display: none;
}
@media (hover: hover) and (pointer: fine) {
  .guide-editor__drop {
    padding: 14px;
    border: 1px dashed var(--admin-field);
    border-radius: 8px;
    background: var(--admin-paper);
  }
  .guide-editor__drop.drag-over {
    outline: 2px solid var(--admin-copper);
  }
  .desktop-hint {
    display: inline;
  }
}
@media (max-width: 640px) {
  .guide-editor__card {
    grid-template-columns: 1fr;
  }
  .guide-editor__preview :is(img, video) {
    max-height: 240px;
  }
  .guide-editor__caption input {
    font-size: 16px;
  }
}
@media (pointer: coarse) {
  .guide-editor :is(.admin-button) {
    min-width: 44px;
    min-height: 44px;
  }
  .guide-editor__actions {
    gap: 8px;
  }
}
</style>

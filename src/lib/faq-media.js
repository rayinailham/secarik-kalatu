// Shared validation, limits, and safe bucket URL helpers for How To Order guide media.
// Safe for both browser and Node/server execution (no server secrets or SvelteKit-only imports).

export const GUIDE_MEDIA_BUCKET = 'guide-media'
export const GUIDE_MEDIA_MAX_ITEMS = 20
export const GUIDE_MEDIA_CAPTION_MAX = 240
export const GUIDE_IMAGE_MAX_BYTES = 5 * 1024 * 1024
export const GUIDE_VIDEO_MAX_BYTES = 20 * 1024 * 1024
export const GUIDE_MEDIA_MAX_DIMENSION = 16384
export const GUIDE_MEDIA_ACCEPT = 'image/jpeg,image/png,image/webp,video/mp4,video/webm'

export const GUIDE_MEDIA_TYPES = /** @type {const} */ ({
  'image/jpeg': { kind: 'image', ext: 'jpg', maxBytes: GUIDE_IMAGE_MAX_BYTES },
  'image/png': { kind: 'image', ext: 'png', maxBytes: GUIDE_IMAGE_MAX_BYTES },
  'image/webp': { kind: 'image', ext: 'webp', maxBytes: GUIDE_IMAGE_MAX_BYTES },
  'video/mp4': { kind: 'video', ext: 'mp4', maxBytes: GUIDE_VIDEO_MAX_BYTES },
  'video/webm': { kind: 'video', ext: 'webm', maxBytes: GUIDE_VIDEO_MAX_BYTES },
})

const UUID_RE = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
const GUIDE_PATH_RE = /^guide\/[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(jpg|png|webp|mp4|webm)$/

const EXT_TO_MIME = /** @type {Record<string, keyof typeof GUIDE_MEDIA_TYPES>} */ ({
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  webm: 'video/webm',
})

/** @typedef {'image' | 'video'} GuideMediaKind */
/** @typedef {keyof typeof GUIDE_MEDIA_TYPES} GuideMediaMime */
/** @typedef {{ id: string, kind: GuideMediaKind, path: string, mime: GuideMediaMime, size: number, caption: string, width: number | null, height: number | null }} StoredGuideMedia */
/** @typedef {StoredGuideMedia & { url: string | null }} PublicGuideMedia */
/** @typedef {PublicGuideMedia & { ticket?: string }} EditableGuideMedia */

/** @param {unknown} mime */
export function normalizeGuideMime(mime) {
  return typeof mime === 'string' ? mime.trim().toLowerCase() : ''
}

/** @param {unknown} mime @returns {(typeof GUIDE_MEDIA_TYPES)[GuideMediaMime] | null} */
export function getGuideMediaSpec(mime) {
  const normalized = normalizeGuideMime(mime)
  return Object.hasOwn(GUIDE_MEDIA_TYPES, normalized)
    ? GUIDE_MEDIA_TYPES[/** @type {GuideMediaMime} */ (normalized)]
    : null
}

/** @param {unknown} path @returns {path is string} */
export function isSafeGuideMediaPath(path) {
  return typeof path === 'string' && GUIDE_PATH_RE.test(path)
}

/** @param {unknown} path @param {unknown} kind @param {unknown} mime */
export function guideMediaPathMatches(path, kind, mime) {
  if (!isSafeGuideMediaPath(path)) return false
  const spec = getGuideMediaSpec(mime)
  if (!spec || spec.kind !== kind) return false
  return path.endsWith(`.${spec.ext}`)
}

/**
 * Builds a public object URL strictly from the configured Supabase project URL and expected bucket/path.
 * Never returns arbitrary external or cross-bucket URLs.
 * @param {unknown} path
 * @param {unknown} supabaseUrl
 */
export function guideMediaUrl(path, supabaseUrl) {
  if (!isSafeGuideMediaPath(path) || typeof supabaseUrl !== 'string') return null
  const base = supabaseUrl.trim().replace(/\/+$/, '')
  if (!/^https?:\/\/[^/\s]+/i.test(base)) return null
  return `${base}/storage/v1/object/public/${GUIDE_MEDIA_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`
}

/** @param {unknown} width @param {unknown} height @returns {{ width: number | null, height: number | null } | null} */
export function normalizeDimensions(width, height) {
  if (width == null && height == null) return { width: null, height: null }
  if (
    Number.isInteger(width) && Number.isInteger(height) &&
    /** @type {number} */ (width) >= 1 && /** @type {number} */ (width) <= GUIDE_MEDIA_MAX_DIMENSION &&
    /** @type {number} */ (height) >= 1 && /** @type {number} */ (height) <= GUIDE_MEDIA_MAX_DIMENSION
  ) {
    return { width: /** @type {number} */ (width), height: /** @type {number} */ (height) }
  }
  return null
}

/** @param {unknown} value */
export function normalizeCaption(value) {
  if (value == null) return ''
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (trimmed.length > GUIDE_MEDIA_CAPTION_MAX) return null
  return trimmed
}

/**
 * Strict server/shared validation of a media upload specification before signing or verification.
 * @param {{ mime: unknown, size: unknown, width?: unknown, height?: unknown }} input
 * @returns {{ ok: true, kind: GuideMediaKind, ext: string, mime: GuideMediaMime, size: number, width: number | null, height: number | null } | { ok: false, message: string }}
 */
export function validateGuideMediaUploadSpec(input) {
  const mime = normalizeGuideMime(input?.mime)
  const spec = getGuideMediaSpec(mime)
  if (!spec) {
    return { ok: false, message: 'Format harus foto (JPEG, PNG, WebP) atau video (MP4, WebM).' }
  }
  const size = input?.size
  if (typeof size !== 'number' || !Number.isInteger(size) || size <= 0) {
    return { ok: false, message: 'Berkas media kosong atau tidak valid.' }
  }
  if (size > spec.maxBytes) {
    return {
      ok: false,
      message: spec.kind === 'image' ? 'Ukuran foto maksimal 5 MB.' : 'Ukuran video maksimal 20 MB.',
    }
  }
  const dims = normalizeDimensions(input?.width ?? null, input?.height ?? null)
  if (!dims) {
    return { ok: false, message: 'Dimensi media tidak valid.' }
  }
  return {
    ok: true,
    kind: spec.kind,
    ext: spec.ext,
    mime: /** @type {GuideMediaMime} */ (mime),
    size,
    width: dims.width,
    height: dims.height,
  }
}

/**
 * Browser-side file preflight validation before reading metadata or requesting a signed upload URL.
 * @param {{ type?: string, name?: string, size?: number }} file
 */
export function validateGuideMediaFile(file) {
  const rawType = typeof file?.type === 'string' ? file.type.split(';')[0].trim().toLowerCase() : ''
  let mime = rawType
  if (!mime && typeof file?.name === 'string') {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    mime = EXT_TO_MIME[ext] ?? ''
  }
  return validateGuideMediaUploadSpec({ mime, size: file?.size, width: null, height: null })
}

/**
 * Parses and sanitizes stored `faq.media` rows into safe public/admin records.
 * Invalid entries or untrusted paths are dropped rather than rendered.
 * @param {unknown} raw
 * @param {string} [supabaseUrl]
 * @returns {PublicGuideMedia[]}
 */
export function parseStoredGuideMedia(raw, supabaseUrl = '') {
  if (!Array.isArray(raw)) return []
  /** @type {PublicGuideMedia[]} */
  const items = []
  const seenIds = new Set()
  const seenPaths = new Set()
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue
    const row = /** @type {Record<string, unknown>} */ (entry)
    if (typeof row.id !== 'string' || !UUID_RE.test(row.id)) continue
    const mime = normalizeGuideMime(row.mime)
    const spec = getGuideMediaSpec(mime)
    if (!spec || row.kind !== spec.kind) continue
    if (!guideMediaPathMatches(row.path, spec.kind, mime)) continue
    if (typeof row.size !== 'number' || !Number.isInteger(row.size) || row.size <= 0 || row.size > spec.maxBytes) continue
    const dims = normalizeDimensions(row.width ?? null, row.height ?? null)
    if (!dims) continue
    const caption = normalizeCaption(row.caption)
    if (caption === null) continue
    const path = /** @type {string} */ (row.path)
    if (seenIds.has(row.id) || seenPaths.has(path)) continue
    seenIds.add(row.id)
    seenPaths.add(path)
    items.push({
      id: row.id,
      kind: spec.kind,
      path,
      mime: /** @type {GuideMediaMime} */ (mime),
      size: row.size,
      caption,
      width: dims.width,
      height: dims.height,
      url: supabaseUrl ? guideMediaUrl(path, supabaseUrl) : null,
    })
    if (items.length >= GUIDE_MEDIA_MAX_ITEMS) break
  }
  return items
}

/** @param {number} bytes */
export function formatMediaBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

/**
 * Strips client preview URLs and non-draft fields before persisting into the draft payload.
 * @param {{ id: string, ticket?: string | null, path?: string | null, caption?: string }} item
 */
export function serializeDraftGuideMediaItem(item) {
  const caption = typeof item.caption === 'string' ? item.caption : ''
  if (item.ticket) return { id: item.id, ticket: item.ticket, caption }
  return { id: item.id, path: item.path ?? '', caption }
}

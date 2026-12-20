// Pure HMAC ticket signing/verification and FAQ media claim/cleanup helpers.
// Isolated from $env/* so unit tests can run directly under `node --test`.
import { DraftError } from '../admin-draft.js'
import {
  GUIDE_MEDIA_BUCKET,
  getGuideMediaSpec,
  guideMediaPathMatches,
  normalizeGuideMime,
  parseStoredGuideMedia,
  validateGuideMediaUploadSpec,
} from '../faq-media.js'
import { equalText, signature } from './auth.js'

const UUID_RE = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
const TICKET_RE = /^[\w-]{1,512}\.[\w-]{43}$/

/**
 * @typedef {{
 *   id: string,
 *   path: string,
 *   kind: 'image' | 'video',
 *   mime: import('../faq-media.js').GuideMediaMime,
 *   size: number,
 *   width: number | null,
 *   height: number | null,
 *   expiry: number
 * }} GuideMediaTicket
 */

/** @param {GuideMediaTicket} ticket @param {string} secret */
export function signGuideMediaTicketWithSecret(ticket, secret) {
  if (!secret) throw new Error('SESSION_SECRET missing')
  const payload = Buffer.from(JSON.stringify(ticket)).toString('base64url')
  return `${payload}.${signature(secret, `guide-media:${payload}`)}`
}

/**
 * Verifies a signed guide-media upload ticket.
 * Uses a dedicated `guide-media:` HMAC domain separate from product/storefront photo tickets.
 * @param {unknown} value
 * @param {string} secret
 * @param {{ now?: number, field?: string, allowExpired?: boolean }} [options]
 * @returns {GuideMediaTicket}
 */
export function readGuideMediaTicketWithSecret(value, secret, options = {}) {
  const { now = Date.now(), field = 'faq', allowExpired = false } = options
  if (!secret) throw new Error('SESSION_SECRET missing')
  if (typeof value !== 'string' || !TICKET_RE.test(value)) {
    throw new DraftError(field, 'Unggahan media tidak valid.')
  }
  const [payload, mac] = value.split('.')
  if (!equalText(mac, signature(secret, `guide-media:${payload}`))) {
    throw new DraftError(field, 'Unggahan media tidak valid.')
  }
  let raw
  try {
    raw = JSON.parse(Buffer.from(payload, 'base64url').toString())
  } catch {
    throw new DraftError(field, 'Unggahan media tidak valid.')
  }
  if (!raw || typeof raw !== 'object') throw new DraftError(field, 'Unggahan media tidak valid.')
  if (typeof raw.id !== 'string' || !UUID_RE.test(raw.id)) {
    throw new DraftError(field, 'Unggahan media tidak valid.')
  }
  if (typeof raw.expiry !== 'number' || !Number.isFinite(raw.expiry)) {
    throw new DraftError(field, 'Unggahan media tidak valid.')
  }
  if (!allowExpired && raw.expiry < now) {
    throw new DraftError(field, 'Unggahan media kedaluwarsa. Pilih berkas lagi.')
  }
  const spec = validateGuideMediaUploadSpec({
    mime: raw.mime,
    size: raw.size,
    width: raw.width ?? null,
    height: raw.height ?? null,
  })
  if (!spec.ok || raw.kind !== spec.kind || !guideMediaPathMatches(raw.path, spec.kind, spec.mime)) {
    throw new DraftError(field, 'Unggahan media tidak valid.')
  }
  return {
    id: raw.id,
    path: raw.path,
    kind: spec.kind,
    mime: spec.mime,
    size: spec.size,
    width: spec.width,
    height: spec.height,
    expiry: raw.expiry,
  }
}

/**
 * Verifies that an uploaded object in `guide-media` exists and matches the signed ticket's MIME and byte size.
 * @param {any} db
 * @param {GuideMediaTicket} ticket
 * @param {string} [field]
 */
export async function verifyGuideMediaObject(db, ticket, field = 'faq') {
  const { data, error } = await db.storage.from(GUIDE_MEDIA_BUCKET).info(ticket.path)
  if (error || !data) {
    throw new DraftError(field, 'Media panduan belum selesai diunggah. Simpan lagi.')
  }
  const spec = getGuideMediaSpec(ticket.mime)
  const actualMime = normalizeGuideMime(String(data.contentType ?? '').split(';')[0])
  const actualSize = data.size
  if (
    !spec ||
    actualMime !== ticket.mime ||
    typeof actualSize !== 'number' ||
    !Number.isFinite(actualSize) ||
    actualSize <= 0 ||
    actualSize > spec.maxBytes ||
    actualSize !== ticket.size
  ) {
    throw new DraftError(field, 'Berkas media tidak sesuai format atau batas ukuran.')
  }
}

/**
 * Validates and resolves all FAQ entries' media before any FAQ table mutation happens.
 * - Old drafts lacking `media` (`media === undefined`) preserve the matching row's published media.
 * - Existing `path` references must exist in the matching saved FAQ row.
 * - New `ticket` uploads must verify HMAC signature, expiry, and storage object metadata.
 * @param {{ id: string | null, title: string, body: string, media?: import('../admin-draft.js').DraftFaqMediaItem[] }[]} entries
 * @param {Map<string, { id: string, title: string, body: string, sort: number, media?: unknown }>} savedRows
 * @param {any} db
 * @param {string} secret
 * @param {number} [now]
 * @returns {Promise<{ id: string | null, title: string, body: string, media: import('../faq-media.js').StoredGuideMedia[] }[]>}
 */
export async function resolveFaqEntriesMediaWithSecret(entries, savedRows, db, secret, now = Date.now()) {
  const seenPaths = new Set()
  /** @type {{ id: string | null, title: string, body: string, media: import('../faq-media.js').StoredGuideMedia[] }[]} */
  const resolved = []

  for (const entry of entries) {
    const savedRow = entry.id ? savedRows.get(entry.id) : null
    const existingList = parseStoredGuideMedia(savedRow?.media ?? [])
    if (entry.media === undefined) {
      const preserved = existingList.map(({ url: _url, ...item }) => item)
      for (const item of preserved) {
        if (seenPaths.has(item.path)) throw new DraftError('faq', 'Ada media duplikat di daftar FAQ.')
        seenPaths.add(item.path)
      }
      resolved.push({ id: entry.id, title: entry.title, body: entry.body, media: preserved })
      continue
    }

    const byPath = new Map(existingList.map((item) => [item.path, item]))
    /** @type {import('../faq-media.js').StoredGuideMedia[]} */
    const resolvedMedia = []

    for (const item of entry.media) {
      if (item.ticket) {
        const ticket = readGuideMediaTicketWithSecret(item.ticket, secret, { now, field: 'faq' })
        if (seenPaths.has(ticket.path)) {
          throw new DraftError('faq', 'Ada media duplikat di daftar FAQ.')
        }
        await verifyGuideMediaObject(db, ticket, 'faq')
        seenPaths.add(ticket.path)
        resolvedMedia.push({
          id: item.id,
          kind: ticket.kind,
          path: ticket.path,
          mime: ticket.mime,
          size: ticket.size,
          caption: item.caption,
          width: ticket.width,
          height: ticket.height,
        })
      } else if (item.path) {
        if (!savedRow) {
          throw new DraftError('faq', 'Ada media yang tidak cocok dengan baris FAQ. Muat ulang halaman.')
        }
        const existing = byPath.get(item.path)
        if (!existing) {
          throw new DraftError('faq', 'Ada media yang sudah dihapus di tempat lain. Muat ulang halaman.')
        }
        if (seenPaths.has(existing.path)) {
          throw new DraftError('faq', 'Ada media duplikat di daftar FAQ.')
        }
        seenPaths.add(existing.path)
        resolvedMedia.push({
          id: item.id,
          kind: existing.kind,
          path: existing.path,
          mime: existing.mime,
          size: existing.size,
          caption: item.caption,
          width: existing.width,
          height: existing.height,
        })
      }
    }

    resolved.push({ id: entry.id, title: entry.title, body: entry.body, media: resolvedMedia })
  }

  return resolved
}

/**
 * Extracts verified staged upload paths from a discarded FAQ draft.
 * Never returns any path still present in published FAQ rows.
 * @param {{ draftFaq: unknown, publishedRows: { media?: unknown }[], secret: string }} input
 * @returns {string[]}
 */
export function collectUnclaimedStagedGuidePaths({ draftFaq, publishedRows, secret }) {
  if (!Array.isArray(draftFaq)) return []
  const publishedPaths = new Set()
  for (const row of publishedRows ?? []) {
    for (const item of parseStoredGuideMedia(row?.media ?? [])) {
      publishedPaths.add(item.path)
    }
  }
  const staged = new Set()
  for (const entry of draftFaq) {
    if (!entry || typeof entry !== 'object' || !Array.isArray(/** @type {any} */ (entry).media)) continue
    for (const item of /** @type {any[]} */ (/** @type {any} */ (entry).media)) {
      if (!item || typeof item !== 'object' || typeof item.ticket !== 'string') continue
      try {
        const ticket = readGuideMediaTicketWithSecret(item.ticket, secret, { allowExpired: true })
        if (!publishedPaths.has(ticket.path)) staged.add(ticket.path)
      } catch {
        // Ignore invalid/tampered tickets during discard cleanup.
      }
    }
  }
  return [...staged]
}

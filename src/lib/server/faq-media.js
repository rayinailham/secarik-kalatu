// SvelteKit server helpers for How To Order guide media tickets, draft hydration, validation, and discard cleanup.
import { env } from '$env/dynamic/private'
import { env as publicEnv } from '$env/dynamic/public'
import {
  GUIDE_MEDIA_BUCKET,
  guideMediaUrl,
  normalizeCaption,
  parseStoredGuideMedia,
} from '$lib/faq-media'
import { checked } from './db'
import {
  collectUnclaimedStagedGuidePaths,
  readGuideMediaTicketWithSecret,
  resolveFaqEntriesMediaWithSecret,
  signGuideMediaTicketWithSecret,
} from './faq-media-tickets'

const UUID_RE = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i

/** @param {import('./faq-media-tickets').GuideMediaTicket} ticket */
export function signGuideMediaTicket(ticket) {
  return signGuideMediaTicketWithSecret(ticket, env.SESSION_SECRET)
}

/** @param {unknown} value @param {{ allowExpired?: boolean, field?: string }} [options] */
export function readGuideMediaTicket(value, options) {
  return readGuideMediaTicketWithSecret(value, env.SESSION_SECRET, options)
}

/**
 * Hydrates draft FAQ media for the admin editor:
 * - If draft lacks `media` (`undefined`), keeps the matching live row's published media.
 * - If draft has staged tickets or existing paths, verifies them and builds safe project bucket URLs.
 * @param {unknown} draftMedia
 * @param {import('$lib/faq-media').PublicGuideMedia[]} liveMedia
 * @returns {(import('$lib/faq-media').PublicGuideMedia & { ticket?: string })[]}
 */
export function hydrateDraftFaqMedia(draftMedia, liveMedia) {
  if (draftMedia === undefined) {
    return liveMedia.map((item) => ({ ...item }))
  }
  if (!Array.isArray(draftMedia)) {
    return []
  }
  const liveByPath = new Map(liveMedia.map((item) => [item.path, item]))
  /** @type {(import('$lib/faq-media').PublicGuideMedia & { ticket?: string })[]} */
  const hydrated = []
  const seenPaths = new Set()

  for (const raw of draftMedia) {
    if (!raw || typeof raw !== 'object') continue
    const item = /** @type {Record<string, unknown>} */ (raw)
    const caption = normalizeCaption(item.caption) ?? ''
    if (typeof item.ticket === 'string') {
      try {
        const ticket = readGuideMediaTicket(item.ticket)
        if (seenPaths.has(ticket.path)) continue
        seenPaths.add(ticket.path)
        hydrated.push({
          id: typeof item.id === 'string' && UUID_RE.test(item.id) ? item.id : ticket.id,
          ticket: item.ticket,
          kind: ticket.kind,
          path: ticket.path,
          mime: ticket.mime,
          size: ticket.size,
          caption,
          width: ticket.width,
          height: ticket.height,
          url: guideMediaUrl(ticket.path, publicEnv.PUBLIC_SUPABASE_URL),
        })
      } catch {
        // Drop unreadable or expired staged tickets on draft load.
      }
    } else if (typeof item.path === 'string') {
      const existing = liveByPath.get(item.path)
      if (!existing || seenPaths.has(existing.path)) continue
      seenPaths.add(existing.path)
      hydrated.push({
        ...existing,
        id: typeof item.id === 'string' && UUID_RE.test(item.id) ? item.id : existing.id,
        caption,
      })
    }
  }
  return hydrated
}

/**
 * Validates and resolves all FAQ entries' media against storage and matching DB rows before mutating `faq`.
 * @param {{ id: string | null, title: string, body: string, media?: import('$lib/admin-draft').DraftFaqMediaItem[] }[]} entries
 * @param {Map<string, { id: string, title: string, body: string, sort: number, media?: unknown }>} savedRows
 * @param {import('./admin-data').DB} db
 */
export async function resolveFaqEntriesMedia(entries, savedRows, db) {
  return resolveFaqEntriesMediaWithSecret(entries, savedRows, db, env.SESSION_SECRET)
}

/**
 * Removes unclaimed staged guide media objects when discarding the FAQ draft.
 * Never deletes any file currently referenced by a published FAQ row.
 * @param {import('./admin-data').DB} db
 * @param {unknown} draftFaq
 */
export async function discardStagedGuideMedia(db, draftFaq) {
  if (!Array.isArray(draftFaq)) return
  const publishedRows = checked(await db.from('faq').select('media'))
  const paths = collectUnclaimedStagedGuidePaths({
    draftFaq,
    publishedRows,
    secret: env.SESSION_SECRET,
  })
  if (paths.length) {
    checked(await db.storage.from(GUIDE_MEDIA_BUCKET).remove(paths))
  }
}

/** @param {unknown} raw */
export function parsePublicFaqMedia(raw) {
  return parseStoredGuideMedia(raw, publicEnv.PUBLIC_SUPABASE_URL)
}

// Parsers for the admin drafts: each admin page keeps its edits in the browser and sends them as JSON on Simpan.
// Everything here runs on the server on untrusted input; messages are shown to the owner.

import { GUIDE_MEDIA_MAX_ITEMS, isSafeGuideMediaPath, normalizeCaption } from './faq-media.js'

const uuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
const broken = 'Perubahan tidak terbaca. Muat ulang halaman lalu ulangi.'

export class DraftError extends Error {
  /** @param {string} field @param {string} message */
  constructor(field, message) {
    super(message)
    this.field = field
  }
}

/** @param {FormDataEntryValue | null} raw @param {string} field */
export function readJson(raw, field) {
  try { return JSON.parse(String(raw ?? '')) } catch { throw new DraftError(field, broken) }
}

/** @param {unknown} value @param {string} field @param {number} max */
export function idList(value, field, max = 500) {
  if (!Array.isArray(value) || value.length > max || !value.every((id) => typeof id === 'string' && uuid.test(id)) || new Set(value).size !== value.length) {
    throw new DraftError(field, broken)
  }
  return /** @type {string[]} */ (value)
}

/** Comma list of sizes, max 20 × 16 chars, duplicates removed. @param {unknown} raw @param {string} field */
export function sizeList(raw, field = 'sizes') {
  const text = typeof raw === 'string' ? raw.trim() : ''
  if (text.length > 360) throw new DraftError(field, 'Ukuran maksimal 360 karakter.')
  const values = text.split(',').map((size) => size.trim()).filter(Boolean)
  if (values.length > 20 || values.some((size) => size.length > 16)) {
    throw new DraftError(field, 'Maksimal 20 ukuran, masing-masing 16 karakter.')
  }
  return [...new Set(values)]
}

/** @param {unknown} raw @param {string} label @param {number} max @param {string} field */
function text(raw, label, max, field) {
  const value = typeof raw === 'string' ? raw.trim() : ''
  if (!value) throw new DraftError(field, `${label} wajib diisi.`)
  if (value.length > max) throw new DraftError(field, `${label} maksimal ${max} karakter.`)
  return value
}

/** @param {unknown} value */
const ticketOf = (value) => {
  if (value == null) return null
  if (typeof value !== 'string' || value.length > 700) throw new DraftError('draft', broken)
  return value
}

/**
 * Photos in their new order: saved ones by id, new uploads by ticket. @param {unknown} value
 * @returns {({ id: string, ticket: null } | { id: null, ticket: string })[]}
 */
export function photoList(value) {
  if (!Array.isArray(value) || value.length > 50) throw new DraftError('draft', broken)
  idList(value.map((row) => row?.id).filter((id) => id != null), 'draft')
  return value.map((row) => {
    const ticket = ticketOf(row?.ticket)
    if (Boolean(ticket) === Boolean(row?.id)) throw new DraftError('draft', broken)
    return ticket ? { id: null, ticket } : { id: row.id, ticket: null }
  })
}

/**
 * Variants in their new order. New ones carry an id made in the browser; `ticket` is a new photo.
 * @param {unknown} value
 * @returns {{ id: string, name: string, sizes: string[], status: 'available' | 'booked' | 'sold', ticket: string | null }[]}
 */
export function variantList(value) {
  if (!Array.isArray(value) || value.length > 100) throw new DraftError('variants', broken)
  idList(value.map((row) => row?.id), 'variants')
  return value.map((row, index) => {
    const status = row.status
    if (status !== 'available' && status !== 'booked' && status !== 'sold') throw new DraftError('variants', broken)
    return {
      id: row.id,
      name: text(row.name, `Nama varian ${index + 1}`, 100, 'variants'),
      sizes: sizeList(row.sizes, 'variants'),
      status,
      ticket: ticketOf(row.ticket),
    }
  })
}

/** @typedef {{ id: string, ticket: string, path: null, caption: string } | { id: string, ticket: null, path: string, caption: string }} DraftFaqMediaItem */

/**
 * Guide media items in their new order: either a signed staged `ticket` or an existing `path`, never both.
 * @param {unknown} value
 * @param {string} [field]
 * @returns {DraftFaqMediaItem[]}
 */
export function faqMediaList(value, field = 'faq') {
  if (!Array.isArray(value) || value.length > GUIDE_MEDIA_MAX_ITEMS) {
    throw new DraftError(field, `Maksimal ${GUIDE_MEDIA_MAX_ITEMS} media per panduan.`)
  }
  idList(value.map((row) => row?.id), field, GUIDE_MEDIA_MAX_ITEMS)
  const seenPaths = new Set()
  return value.map((row) => {
    const caption = normalizeCaption(row?.caption)
    if (caption === null) throw new DraftError(field, 'Keterangan media maksimal 240 karakter.')
    const ticket = ticketOf(row?.ticket)
    const hasPath = row?.path != null
    if (Boolean(ticket) === hasPath) throw new DraftError(field, broken)
    if (ticket) {
      return { id: /** @type {string} */ (row.id), ticket, path: null, caption }
    }
    if (!isSafeGuideMediaPath(row.path) || seenPaths.has(row.path)) {
      throw new DraftError(field, broken)
    }
    seenPaths.add(row.path)
    return { id: /** @type {string} */ (row.id), ticket: null, path: row.path, caption }
  })
}

/** FAQ entries in their new order; `id: null` = new. Preserves omitted `media` for legacy drafts. @param {unknown} value */
export function faqList(value) {
  if (!Array.isArray(value) || value.length > 100) throw new DraftError('faq', broken)
  idList(value.map((row) => row?.id).filter((id) => id != null), 'faq')
  return value.map((row, index) => {
    const entry = {
      id: /** @type {string | null} */ (row.id ?? null),
      title: text(row.title, `Pertanyaan ${index + 1}`, 160, 'faq'),
      body: text(row.body, `Jawaban ${index + 1}`, 8000, 'faq'),
    }
    if (row.media === undefined) return entry
    return { ...entry, media: faqMediaList(row.media, 'faq') }
  })
}

/** Catalog draft: products in order with their switches. @param {unknown} value */
export function catalogList(value) {
  if (!Array.isArray(value) || value.length > 500) throw new DraftError('catalog', broken)
  idList(value.map((row) => row?.id), 'catalog')
  return value.map((row) => {
    if (typeof row.published !== 'boolean' || typeof row.highlight !== 'boolean') throw new DraftError('catalog', broken)
    return { id: /** @type {string} */ (row.id), published: row.published, highlight: row.highlight }
  })
}

/**
 * Rows whose position changed: new sort = (index + 1) × 1024.
 * @param {string[]} order @param {{ id: string, sort: number }[]} current
 */
export function sortChanges(order, current) {
  const sorts = new Map(current.map((row) => [row.id, row.sort]))
  return order.map((id, index) => ({ id, sort: (index + 1) * 1024 })).filter(({ id, sort }) => sorts.get(id) !== sort)
}

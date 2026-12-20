const HOW_TO_ORDER_TITLES = new Set([
  'how to order',
  'cara pesan',
  'cara memesan',
  'cara pemesanan',
  'cara order',
])

/** @param {string} title */
export function normalizeFaqTitle(title) {
  return String(title ?? '').trim().replace(/\s+/g, ' ').replace(/[?:!]+$/, '').trim().toLowerCase()
}

/** @param {string} title */
export function isHowToOrderTitle(title) {
  return HOW_TO_ORDER_TITLES.has(normalizeFaqTitle(title))
}

/**
 * Extracts the first matching How To Order entry without mutating the input list.
 * @template {{ title: string }} T
 * @param {T[]} entries
 * @returns {{ guide: T | null, remaining: T[] }}
 */
export function splitHowToOrderFaq(entries) {
  const guide = entries.find((entry) => isHowToOrderTitle(entry.title)) ?? null
  const remaining = guide ? entries.filter((entry) => entry !== guide) : [...entries]
  return { guide, remaining }
}

/** @param {string} href @param {string} [anchorBase] */
export function faqHref(href, anchorBase = '') {
  if (anchorBase && /^#[\w-]+$/.test(href)) return `${anchorBase}${href}`
  return href
}

/** @param {string} text */
export function faqInline(text) {
  return text.split(/(\[[^\]\n]+\]\([^()\s]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).filter(Boolean).map((part) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link && /^(https?:\/\/|mailto:|\/?#[\w-]+$)/i.test(link[2])) {
      return { type: 'link', text: link[1], href: link[2] }
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return { type: 'strong', text: part.slice(2, -2) }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return { type: 'em', text: part.slice(1, -1) }
    return { type: 'text', text: part }
  })
}

/** @param {string} body @param {number} [max] */
export function faqPlainSummary(body, max = 155) {
  const text = String(body ?? '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(^|\n)###\s+/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).replace(/\s+\S*$/, '')}…`
}

/** @param {string} body */
export function faqBlocks(body) {
  /** @type {{ type: string, lines: string[] }[]} */
  const blocks = []
  let previous
  for (const line of body.split(/\r?\n/)) {
    if (!line.trim()) {
      previous = undefined
      continue
    }
    const marker = line.match(/^(### |\d+\. |- )/)
    const type = !marker ? 'p' : marker[0] === '### ' ? 'h3' : marker[0] === '- ' ? 'ul' : 'ol'
    if (!previous || previous.type !== type || type === 'h3') {
      previous = { type, lines: [] }
      blocks.push(previous)
    }
    previous.lines.push(line.slice(marker?.[0].length ?? 0))
  }
  return blocks
}

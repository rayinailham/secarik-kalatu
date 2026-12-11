/** @param {string} text */
export function faqInline(text) {
  return text.split(/(\[[^\]\n]+\]\([^()\s]+\)|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).filter(Boolean).map((part) => {
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/)
    if (link && /^(https?:\/\/|mailto:|#[\w-]+$)/i.test(link[2])) {
      return { type: 'link', text: link[1], href: link[2] }
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return { type: 'strong', text: part.slice(2, -2) }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return { type: 'em', text: part.slice(1, -1) }
    return { type: 'text', text: part }
  })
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

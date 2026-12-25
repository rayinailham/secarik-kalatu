/**
 * Splits a product description at its "Catatan:" marker into the description itself and
 * the numbered notes after it ("1. … 2. …"), so the page can show the notes separately.
 * shortcut: notes live inside desc_id; move to their own column once Sifa decides
 * whether notes are per product or shared by every product.
 * @param {string | null | undefined} text
 * @returns {{ body: string, notes: string[] }}
 */
export function splitNotes(text) {
  const [body = '', rest = ''] = (text ?? '').split(/\s*Catatan:\s*/i, 2)
  const notes = rest.split(/(?:^|\s+)\d+\.\s+/).map((note) => note.trim()).filter(Boolean)
  return { body: body.trim(), notes }
}

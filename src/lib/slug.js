/** URL slug from free text, within the 80-char `[a-z0-9-]+` rule the server checks. @param {string} text */
export const slugify = (text) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-+|-+$/g, '')

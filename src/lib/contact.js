/** @typedef {{ whatsapp: string, wa_template: string, email: string, instagram: string, tiktok: string }} Settings */

/** @param {string} number @param {string} [message] */
export const whatsappLink = (number, message = 'hai kak!') =>
  `https://wa.me/${number}?text=${encodeURIComponent(message)}`

/** @param {string} template @param {string} product @param {string} variant */
export const orderMessage = (template, product, variant) =>
  template.replace(/\{(product|variant)\}/g, (_, key) => key === 'product' ? product : variant)

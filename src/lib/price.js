/**
 * Writes every amount in a price as rupiah: "85000" → "Rp85.000", "rp 69.000 - 89000" → "Rp69.000 - Rp89.000".
 * Other text is kept, so "mulai 50000" becomes "mulai Rp50.000".
 * @param {string} text
 */
export function rupiah(text) {
  return text.replace(/(?:rp\.?\s*)?(\d[\d.,]*)/gi, (match, amount) => {
    const digits = amount.replace(/[.,]\d{1,2}$/, '').replace(/\D/g, '')
    return digits ? `Rp${digits.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+$)/g, '.')}` : match
  })
}

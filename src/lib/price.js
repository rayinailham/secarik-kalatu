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

/** Lowest amount in a price ("Rp69.000 - Rp89.000" → 69000), or null without one. @param {string | null | undefined} text */
export function lowest(text) {
  const amounts = rupiah(text ?? '').match(/(?<=Rp)[\d.]+/g)?.map((amount) => Number(amount.replace(/\./g, ''))) ?? []
  return amounts.length ? Math.min(...amounts) : null
}

/** The struck price is the price before the discount, so it must be higher. @param {string | null | undefined} price @param {string | null | undefined} old */
export const oldPriceTooLow = (price, old) => {
  const now = lowest(price), before = lowest(old)
  return now !== null && before !== null && before <= now
}

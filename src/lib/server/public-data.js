import { error, isHttpError } from '@sveltejs/kit'
import { storefrontDefaults } from '$lib/data/storefront'
import { splitHowToOrderFaq } from '$lib/faq'
import { HERO_SRC, HERO_SRCSET } from '$lib/hero'
import { EMAIL, SOCIALS, WA_NUMBER } from '$lib/data/contact'
import { checked, database, photoUrl } from './db'
import { parsePublicFaqMedia } from './faq-media'

const fallback = {
  whatsapp: WA_NUMBER,
  wa_template: 'hai kak! aku tertarik dengan {product} varian {variant}, masih available kah? thank you!',
  email: EMAIL,
  instagram: SOCIALS.find((social) => social.id === 'instagram')?.href ?? '',
  tiktok: SOCIALS.find((social) => social.id === 'tiktok')?.href ?? '',
}

export async function loadSettings(db = database()) {
  const rows = checked(await db.from('settings').select('key, value').in('key', Object.keys(fallback)))
  return /** @type {import('$lib/contact').Settings} */ ({ ...fallback, ...Object.fromEntries(rows.map(({ key, value }) => [key, value])) })
}

/** @param {string} [slug] */
export async function loadProducts(slug) {
  let query = database().from('products')
    .select('*, product_photos(id, path, thumb_path, width, height), variants(id, name, sizes, photo_path, thumb_path, status)')
    .eq('published', true)
    .order('sort').order('id')
  for (const table of ['product_photos', 'variants']) {
    query = query.order('sort', { referencedTable: table }).order('id', { referencedTable: table })
  }
  if (slug !== undefined) query = query.eq('slug', slug)
  return checked(await query).map((row) => ({
    slug: row.slug, name: row.name, type: row.type, descId: row.desc_id, priceText: typeof row.price_text === 'string' ? row.price_text.trim() : '',
    priceOldText: typeof row.price_old_text === 'string' ? row.price_old_text.trim() : '',
    bullets: /** @type {string[]} */ (row.bullets), sizes: /** @type {string[]} */ (row.sizes),
    highlight: /** @type {boolean} */ (row.highlight),
    photos: row.product_photos.map(({ path }) => photoUrl(path) ?? ''),
    thumbnails: row.product_photos.map(({ thumb_path, path }) => photoUrl(thumb_path ?? path) ?? ''),
    dimensions: row.product_photos.map(({ width, height }) => ({ width: width ?? undefined, height: height ?? undefined })),
    variants: row.variants.map(({ id, name, sizes, photo_path, thumb_path, status }) => ({
      id, name, sizes: /** @type {string[]} */ (sizes), photo: photoUrl(photo_path),
      thumbnail: photoUrl(thumb_path ?? photo_path), status: /** @type {'available' | 'booked' | 'sold'} */ (status),
    })),
    sizeChart: /** @type {{ columns: string[], rows: string[][] } | null} */ (row.size_chart ?? null),
  }))
}

export async function loadFaq() {
  const rows = checked(await database().from('faq').select('id, title, body, media').order('sort').order('id'))
  return rows.map((row) => ({
    id: /** @type {string} */ (row.id),
    title: /** @type {string} */ (row.title),
    body: /** @type {string} */ (row.body),
    media: parsePublicFaqMedia(row.media),
  }))
}

/**
 * Resolves contact links in FAQ entries and separates the How To Order guide from home FAQ entries.
 * @param {Awaited<ReturnType<typeof loadFaq>>} entries
 * @param {import('$lib/contact').Settings} settings
 */
export function partitionFaq(entries, settings) {
  const resolved = entries.map((entry) => ({ ...entry, body: faqContacts(entry.body, settings) }))
  return splitHowToOrderFaq(resolved)
}

/** @template T @param {() => Promise<T>} load */
export async function publicRead(load) {
  try {
    return await load()
  } catch (cause) {
    if (isHttpError(cause)) throw cause
    error(503, 'Katalog sedang sulit dimuat. Coba lagi sebentar.')
  }
}

/** @param {string} body @param {import('$lib/contact').Settings} settings */
export function faqContacts(body, settings) {
  return body.replace(/\[([^\]]+)\]\((https:\/\/wa\.me\/\d+|mailto:[^\s)]+)\)/g, (match, label, href) => {
    if (href === `https://wa.me/${fallback.whatsapp}`) {
      return `[${settings.whatsapp === fallback.whatsapp ? label : '+' + settings.whatsapp}](https://wa.me/${settings.whatsapp})`
    }
    if (href === `mailto:${fallback.email}`) {
      return `[${label === fallback.email ? settings.email : label}](mailto:${settings.email})`
    }
    return match
  })
}

export async function loadStorefront(db = database()) {
  const rows = checked(await db.from('settings').select('key, value').in('key', ['storefront', 'storefront_hero', 'storefront_footer', 'storefront_og']))
  const values = Object.fromEntries(rows.map(({ key, value }) => [key, value]))
  const copy = Object.fromEntries(Object.entries(storefrontDefaults).map(([key, fallback]) => [
    key, typeof values.storefront?.[key] === typeof fallback ? values.storefront[key] : fallback,
  ]))
  /** @param {string} key */
  function images(key) {
    const value = values[key]
    if (!Array.isArray(value)) return []
    return value.filter((image) => typeof image?.path === 'string' && image.width > 0 && image.height > 0)
      .map((image) => ({ src: photoUrl(image.path), width: Number(image.width), height: Number(image.height) }))
  }
  const hero = images('storefront_hero')
  const full = hero.at(-1)
  return {
    .../** @type {typeof storefrontDefaults} */ (copy),
    hero: {
      src: full?.src ?? HERO_SRC, width: full?.width ?? 1800, height: full?.height ?? 2400,
      srcset: full ? hero.map((image) => `${image.src} ${image.width}w`).join(', ') : HERO_SRCSET,
    },
    footer: images('storefront_footer')[0] ?? { src: '/footer-feature.webp', width: 1200, height: 1500 },
    og: images('storefront_og')[0] ?? { src: '/og.jpg', width: 1200, height: 630 },
  }
}

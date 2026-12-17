// Photos picked in the admin go to storage right away; the draft keeps their ticket until it is published.

/** @typedef {{ blob: Blob, width: number, height: number }} Image */
/** @typedef {{ images: Image[], url: string, name: string }} Staged */

/** @param {Record<string, unknown>} payload */
async function prepare(payload) {
  const response = await fetch('/admin/api/upload', {
    method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(payload),
  })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(result.message ?? (response.status === 401 ? 'Sesi berakhir. Masuk lagi.' : 'Unggahan gagal. Coba lagi.'))
  return /** @type {{ ticket: string, uploads: string[] }} */ (result)
}

/** @param {string} url @param {Blob} blob */
function put(url, blob) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', url)
    xhr.timeout = 90000
    xhr.setRequestHeader('Content-Type', 'image/webp')
    xhr.setRequestHeader('Cache-Control', 'max-age=31536000')
    xhr.onload = () => xhr.status >= 200 && xhr.status < 300 ? resolve(undefined) : reject(new Error('Foto gagal diunggah. Coba lagi.'))
    xhr.onerror = xhr.ontimeout = () => reject(new Error('Koneksi terputus saat mengunggah. Coba lagi.'))
    xhr.send(blob)
  })
}

/**
 * Uploads one picked photo and returns the ticket the publish action claims.
 * @param {Staged} staged @param {{ product: string, variant?: string } | { kind: string }} target
 */
export async function upload(staged, target) {
  const { images } = staged
  const { ticket, uploads } = await prepare('kind' in target
    ? { ...target, dimensions: images.map(({ width, height }) => ({ width, height })) }
    : { ...target, width: images[0].width, height: images[0].height })
  for (const [index, image] of images.entries()) await put(uploads[index], image.blob)
  return ticket
}

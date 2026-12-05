// Thin wrapper over SetupHttpServer.kt's /api/* routes - same contract the old
// setup/index.html used: the token travels as a header (not just the query string
// it arrived in, which a phone's "Share" or "copy link" can lose), and a non-OK
// response's JSON body carries the human-readable error in `error`.

export const token = new URLSearchParams(location.search).get('token') || ''

/**
 * Appends the chosen language to a request.
 *
 * The display translates the schema it sends - field labels, option names, step
 * titles - so the language has to travel with the question, not be applied to the
 * answer. Imported lazily to keep api.js free of a cycle with i18n.js.
 */
function withLang(path) {
  const lang = (() => {
    try { return localStorage.getItem('setupLang') || '' } catch (e) { return '' }
  })()
  if (!lang) return path
  return path + (path.indexOf('?') === -1 ? '?' : '&') + 'lang=' + encodeURIComponent(lang)
}

class ApiError extends Error {
  constructor(message, body) {
    super(message)
    this.body = body
  }
}

export async function api(path, opts = {}) {
  const headers = { 'X-Setup-Token': token, ...(opts.headers || {}) }
  const res = await fetch(withLang(path), { ...opts, headers })
  const body = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(body.error || res.statusText, body)
  return body
}

export function apiPost(path, data, opts = {}) {
  return api(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    ...opts
  })
}

/**
 * Uploads one file to the display itself - an adhan recording or a photo.
 *
 * Multipart, and deliberately no Content-Type of our own: the browser has to set it
 * so it can put the boundary in. The file never leaves the LAN; see LocalMediaStore.kt
 * for why none of this is hosted.
 */
export function uploadMedia(slot, file) {
  const body = new FormData()
  body.append('slot', slot)
  body.append('file', file, file.name)
  return api('/api/media/upload', { method: 'POST', body })
}

/**
 * What this display is holding. Fetched once and shared: several fields ask, and the
 * answer is the same for all of them. Call [refreshMedia] after an upload.
 */
let mediaPromise = null
export function listMedia() {
  if (!mediaPromise) mediaPromise = api('/api/media').catch(() => ({ media: [] }))
  return mediaPromise
}
export function refreshMedia() {
  mediaPromise = null
  return listMedia()
}

/** The bytes of a stored file, straight from the display. */
export function mediaFileUrl(slot, version) {
  const v = version ? `&v=${version}` : ''
  return `/api/media/file?slot=${encodeURIComponent(slot)}&token=${encodeURIComponent(token)}${v}`
}

// Thin wrapper over SetupHttpServer.kt's /api/* routes - same contract the old
// setup/index.html used: the token travels as a header (not just the query string
// it arrived in, which a phone's "Share" or "copy link" can lose), and a non-OK
// response's JSON body carries the human-readable error in `error`.

export const token = new URLSearchParams(location.search).get('token') || ''

class ApiError extends Error {
  constructor(message, body) {
    super(message)
    this.body = body
  }
}

export async function api(path, opts = {}) {
  const headers = { 'X-Setup-Token': token, ...(opts.headers || {}) }
  const res = await fetch(path, { ...opts, headers })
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

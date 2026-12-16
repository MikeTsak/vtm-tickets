import { reactive } from 'vue'

// The API sets its session cookie on api.attlarp.gr (SameSite=Lax). tickets.attlarp.gr is
// same-site with it, so a portal login carries over with credentials: 'include'.
// Locally the Vite dev server proxies /api, so the base stays empty.
const local = ['localhost', '127.0.0.1'].includes(location.hostname)
const BASE = import.meta.env.VITE_API_BASE ?? (local ? '' : 'https://api.attlarp.gr')

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status }
}

export async function api(path, { method = 'GET', body, key } = {}) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (method !== 'GET' && key) headers['Idempotency-Key'] = key
  let res
  try {
    res = await fetch(BASE + path, { method, credentials: 'include', headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'network')
  }
  const type = res.headers.get('content-type') || ''
  const data = type.includes('json') ? await res.json().catch(() => ({})) : await res.text()
  if (!res.ok) throw new ApiError(res.status, data?.error || res.statusText)
  return data
}

export const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2))

export const session = reactive({ user: null, loaded: false })
let pending = null

export function loadSession(force = false) {
  if (session.loaded && !force) return Promise.resolve()
  pending ||= api('/api/auth/me')
    .then((d) => { session.user = d.user })
    .catch(() => { session.user = null })
    .finally(() => { session.loaded = true; pending = null })
  return pending
}

export async function login(email, password) {
  await api('/api/auth/login', { method: 'POST', body: { email, password } })
  await loadSession(true)
}

export async function logout() {
  await api('/api/auth/logout', { method: 'POST' }).catch(() => {})
  session.user = null
}

export const apiUrl = (path) => BASE + path

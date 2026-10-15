import createClient, { type Middleware } from 'openapi-fetch'

import type { paths } from './schema'

/** Backend xato formati: {"code", "message", "details"}. */
export class ApiError extends Error {
  readonly code: string
  readonly details: Record<string, unknown>
  readonly status: number

  constructor(code: string, message: string, status: number, details: Record<string, unknown> = {}) {
    super(message)
    this.code = code
    this.status = status
    this.details = details
  }
}

/** Backend manzili `.env` dagi `VITE_API_URL` dan; bo'sh bo'lsa — shu domen (prod'da Nginx orqali). */
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')

const ACCESS = 'attendance.access'
const REFRESH = 'attendance.refresh'

export const tokens = {
  get access() {
    return localStorage.getItem(ACCESS)
  },
  get refresh() {
    return localStorage.getItem(REFRESH)
  },
  save(access: string, refresh: string) {
    localStorage.setItem(ACCESS, access)
    localStorage.setItem(REFRESH, refresh)
  },
  clear() {
    localStorage.removeItem(ACCESS)
    localStorage.removeItem(REFRESH)
  },
}

let onSessionExpired: () => void = () => {}
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler
}

let refreshing: Promise<boolean> | null = null

/** Refresh token bilan yangi access olish (bir vaqtda faqat bitta so'rov). */
async function refreshTokens(): Promise<boolean> {
  const refresh = tokens.refresh
  if (!refresh) return false
  refreshing ??= fetch(`${API_URL}/api/v1/auth/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh }),
  })
    .then(async (response) => {
      if (!response.ok) return false
      const data = (await response.json()) as { access: string; refresh?: string }
      tokens.save(data.access, data.refresh ?? refresh)
      return true
    })
    .catch(() => false)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

const auth: Middleware = {
  onRequest({ request }) {
    const access = tokens.access
    if (access && !request.url.includes('/auth/login/')) request.headers.set('Authorization', `Bearer ${access}`)
    return request
  },
  async onResponse({ request, response, options }) {
    if (response.status !== 401 || request.url.includes('/auth/')) return response
    if (!(await refreshTokens())) {
      tokens.clear()
      onSessionExpired()
      return response
    }
    const retry = new Request(request, { headers: new Headers(request.headers) })
    retry.headers.set('Authorization', `Bearer ${tokens.access}`)
    // `options.fetch(...)` ko'rinishida chaqirilsa `this` = options bo'lib, brauzer "Illegal invocation" beradi
    const retryFetch = options.fetch
    return retryFetch(retry)
  },
}

export const api = createClient<paths>({ baseUrl: API_URL })
api.use(auth)

type Result<T> = { data?: T; error?: unknown; response: Response }

/** openapi-fetch natijasi → ma'lumot yoki ApiError. */
export async function unwrap<T>(promise: Promise<Result<T>>): Promise<T> {
  const { data, error, response } = await promise
  if (response.ok) return data as T
  const body = (error ?? {}) as { code?: string; message?: string; details?: Record<string, unknown> }
  throw new ApiError(
    body.code ?? 'server',
    body.message ?? `Serverda xatolik (${response.status}).`,
    response.status,
    body.details ?? {},
  )
}

/** Himoyalangan rasm (Authorization bilan) → brauzerda ko'rsatish uchun object URL. */
export async function fetchPhotoUrl(path: string): Promise<string> {
  const url = `${API_URL}${path}`
  let response = await fetch(url, { headers: { Authorization: `Bearer ${tokens.access}` } })
  if (response.status === 401 && (await refreshTokens())) {
    response = await fetch(url, { headers: { Authorization: `Bearer ${tokens.access}` } })
  }
  if (!response.ok) throw new ApiError('photo', "Rasm yo'q yoki saqlash muddati tugagan.", response.status)
  return URL.createObjectURL(await response.blob())
}

/** Validatsiya xatolaridan birinchi matn (forma ostida ko'rsatish uchun). */
export function errorText(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Kutilmagan xatolik.'
  if (error.code === 'validation_error') {
    const first = Object.entries(error.details)[0]
    if (first) {
      const [field, value] = first
      const text = Array.isArray(value) ? String(value[0]) : String(value)
      return field === 'non_field_errors' ? text : `${field}: ${text}`
    }
  }
  return error.message
}

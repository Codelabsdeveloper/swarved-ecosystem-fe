import type { InstitutionApi } from '@/api/local/store'
import { ApiError } from '@/domain/errors'

const base = (import.meta.env.VITE_FRAPPE_URL ?? '').replace(/\/$/, '')

async function call<T>(method: string, args: unknown): Promise<T> {
  if (!base) throw new ApiError('Set VITE_FRAPPE_URL to the ERPNext site.', 'validation')
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  }
  const key = import.meta.env.VITE_FRAPPE_API_KEY
  const secret = import.meta.env.VITE_FRAPPE_API_SECRET
  if (key && secret) headers.Authorization = `token ${key}:${secret}`
  const response = await fetch(`${base}/api/method/swarved_setu.api.dispatch`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({ method, args }),
  })
  const payload = (await response.json().catch(() => ({}))) as { message?: T; exception?: string; _error_message?: string }
  if (!response.ok) {
    throw new ApiError(payload._error_message || payload.exception || 'The ERPNext request failed.', 'validation')
  }
  return (payload.message ?? payload) as T
}

async function login(email: string, password: string) {
  const response = await fetch(`${base}/api/method/login`, {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ usr: email, pwd: password }),
  })
  if (!response.ok) throw new ApiError('Email or password is incorrect.', 'validation')
  return call<Awaited<ReturnType<InstitutionApi['login']>>>('restore', null)
}

/**
 * ERPNext / Frappe v16 adapter.
 * The session user is taken from the Frappe cookie on the server.
 * Client-supplied roles are not sent. `swarved_setu.api.dispatch` must authorize from `frappe.session.user`.
 */
const sessionFree = new Set(['selfRegister', 'publicGeography', 'listWorkspaceAccounts', 'restore'])

export function createFrappeApi(): InstitutionApi {
  return new Proxy({} as InstitutionApi, {
    get(_target, property) {
      if (property === 'login') return login
      if (typeof property !== 'string') return undefined
      if (sessionFree.has(property)) {
        return (...args: unknown[]) => call(property, args.length <= 1 ? (args[0] ?? null) : args)
      }
      return (_actor: unknown, ...rest: unknown[]) => call(property, rest.length <= 1 ? (rest[0] ?? null) : rest)
    },
  })
}

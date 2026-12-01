import type { ApiProblem } from '@/types'

const configuredOrigin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
export const API_ROOT = configuredOrigin ? `${configuredOrigin}/api` : '/api'

let accessToken: string | null = null
let refreshHandler: (() => Promise<boolean>) | null = null

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly problem?: ApiProblem,
  ) {
    super(message)
    this.name = 'ApiError'
  }

  get fields(): Record<string, string> {
    return this.problem?.errors ?? {}
  }
}

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function setRefreshHandler(handler: (() => Promise<boolean>) | null) {
  refreshHandler = handler
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  skipAuthRefresh?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, skipAuthRefresh = false, headers: rawHeaders, ...rest } = options
  const headers = new Headers(rawHeaders)

  if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_ROOT}${path}`, {
      ...rest,
      headers,
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    throw new ApiError(
      error instanceof Error ? error.message : 'Network request failed.',
      0,
    )
  }

  if (response.status === 401 && !skipAuthRefresh && refreshHandler) {
    const refreshed = await refreshHandler()
    if (refreshed) {
      return apiRequest<T>(path, { ...options, skipAuthRefresh: true })
    }
  }

  if (!response.ok) {
    const contentType = response.headers.get('Content-Type') ?? ''
    let problem: ApiProblem | undefined

    if (contentType.includes('json')) {
      try {
        problem = (await response.json()) as ApiProblem
      } catch {
        problem = undefined
      }
    }

    throw new ApiError(
      problem?.detail ?? problem?.title ?? `Request failed with status ${response.status}.`,
      response.status,
      problem,
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('Content-Type') ?? ''
  if (contentType.includes('json')) {
    return (await response.json()) as T
  }
  return (await response.text()) as T
}

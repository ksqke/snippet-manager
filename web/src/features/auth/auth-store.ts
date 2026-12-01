import { create } from 'zustand'

import { queryClient } from '@/app/query-client'
import { setAccessToken, setRefreshHandler } from '@/lib/api-client'
import { userFromApi } from '@/lib/users'
import { authApi, type AuthSession, type LoginInput, type RegisterInput } from '@/services/auth'
import type { ApiUser, User } from '@/types'

export type AuthStatus = 'loading' | 'anonymous' | 'authenticated'

interface AuthState {
  status: AuthStatus
  account: ApiUser | null
  user: User | null
  login: (input: LoginInput) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<boolean>
  bootstrap: () => Promise<void>
  applySession: (session: AuthSession) => void
  clearSession: () => void
}

let refreshPromise: Promise<boolean> | null = null
let bootstrapStarted = false

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'loading',
  account: null,
  user: null,

  applySession: (session) => {
    setAccessToken(session.accessToken)
    set({
      status: 'authenticated',
      account: session.user,
      user: userFromApi(session.user),
    })
  },

  clearSession: () => {
    setAccessToken(null)
    set({
      status: 'anonymous',
      account: null,
      user: null,
    })
  },

  login: async (input) => {
    const session = await authApi.login(input)
    get().applySession(session)
    queryClient.clear()
  },

  register: async (input) => {
    const session = await authApi.register(input)
    get().applySession(session)
    queryClient.clear()
  },

  logout: async () => {
    try {
      await authApi.logout()
    } catch {
      // Local state is cleared even if the server call fails.
    } finally {
      get().clearSession()
      queryClient.clear()
    }
  },

  refresh: async () => {
    if (refreshPromise) return refreshPromise

    refreshPromise = (async () => {
      try {
        const session = await authApi.refresh()
        if (!session) {
          get().clearSession()
          return false
        }
        get().applySession(session)
        return true
      } catch {
        get().clearSession()
        return false
      } finally {
        refreshPromise = null
      }
    })()

    return refreshPromise
  },

  bootstrap: async () => {
    if (bootstrapStarted) return
    bootstrapStarted = true
    await get().refresh()
    if (get().status === 'authenticated') {
      // Public queries may have run before the refresh cookie resolved; refetch
      // them with the authenticated viewer so stars and stats are accurate.
      await queryClient.resetQueries()
    }
  },
}))

// A 401 from any API request triggers one deduplicated refresh and a retry.
setRefreshHandler(async () => useAuthStore.getState().refresh())

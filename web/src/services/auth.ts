import { apiRequest, ApiError } from '@/lib/api-client'
import type { ApiAuthResponse, ApiUser } from '@/types'

export interface AuthSession {
  user: ApiUser
  accessToken: string
  expiresIn: number
}

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput extends LoginInput {
  username: string
}

function mapSession(response: ApiAuthResponse): AuthSession {
  return {
    user: response.user,
    accessToken: response.access_token,
    expiresIn: response.expires_in,
  }
}

export const authApi = {
  async login(input: LoginInput): Promise<AuthSession> {
    const response = await apiRequest<ApiAuthResponse>('/auth/login', {
      method: 'POST',
      body: input,
      skipAuthRefresh: true,
    })
    return mapSession(response)
  },

  async register(input: RegisterInput): Promise<AuthSession> {
    const response = await apiRequest<ApiAuthResponse>('/auth/register', {
      method: 'POST',
      body: input,
      skipAuthRefresh: true,
    })
    return mapSession(response)
  },

  async refresh(): Promise<AuthSession | null> {
    try {
      const response = await apiRequest<ApiAuthResponse>('/auth/refresh', {
        method: 'POST',
        skipAuthRefresh: true,
      })
      return mapSession(response)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return null
      }
      throw error
    }
  },

  async logout(): Promise<void> {
    await apiRequest<void>('/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    })
  },
}

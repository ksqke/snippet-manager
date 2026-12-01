import { useEffect } from 'react'

import { useAuthStore } from '@/features/auth/auth-store'

export function AuthBootstrap() {
  useEffect(() => {
    void useAuthStore.getState().bootstrap()
  }, [])

  return null
}

import { create } from 'zustand'

export type AuthMode = 'login' | 'register'

interface UiState {
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void

  authDialogOpen: boolean
  authMode: AuthMode
  authRedirect: string | null
  openAuth: (mode?: AuthMode, redirect?: string) => void
  closeAuth: () => void
  setAuthMode: (mode: AuthMode) => void
}

export const useUiStore = create<UiState>((set) => ({
  mobileSidebarOpen: false,
  setMobileSidebarOpen: (mobileSidebarOpen) => set({ mobileSidebarOpen }),

  authDialogOpen: false,
  authMode: 'login',
  authRedirect: null,
  openAuth: (mode = 'login', redirect) =>
    set({ authDialogOpen: true, authMode: mode, authRedirect: redirect ?? null }),
  closeAuth: () => set({ authDialogOpen: false, authRedirect: null }),
  setAuthMode: (authMode) => set({ authMode }),
}))

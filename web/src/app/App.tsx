import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'

import { queryClient } from '@/app/query-client'
import { AppShell } from '@/components/layout/app-shell'
import { PageLoading } from '@/components/layout/page-loading'
import { ToastProvider } from '@/components/ui/toast'
import { DiscoverPage } from '@/features/discover/discover-page'
import { AuthBootstrap } from '@/features/auth/auth-bootstrap'
import { AuthDialog } from '@/features/auth/auth-dialog'
import { NotFoundPage } from '@/pages/not-found-page'

const EditorPage = lazy(() => import('@/features/editor/editor-page'))
const PublicSnippetPage = lazy(
  () => import('@/features/public-snippet/public-snippet-page'),
)
const SharePage = lazy(() => import('@/features/public-snippet/share-page'))

function ScrollToTop() {
  const { pathname } = useLocation()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])

  return null
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <BrowserRouter>
          <AuthBootstrap />
          <ScrollToTop />
          <Suspense fallback={<PageLoading />}>
            <Routes>
              <Route element={<AppShell />}>
                <Route index element={<DiscoverPage />} />
              </Route>

              <Route path="/new" element={<EditorPage />} />
              <Route path="/snippets/:id/edit" element={<EditorPage />} />
              <Route path="/s/:slug" element={<PublicSnippetPage />} />
              <Route path="/share/:token" element={<SharePage />} />

              <Route path="/me" element={<Navigate to="/?scope=mine" replace />} />
              <Route path="/starred" element={<Navigate to="/?scope=starred" replace />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
          <AuthDialog />
        </BrowserRouter>
      </ToastProvider>
    </QueryClientProvider>
  )
}

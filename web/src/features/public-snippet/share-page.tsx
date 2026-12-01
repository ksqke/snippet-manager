import { AlertTriangle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { PublicTopbar } from '@/features/public-snippet/public-topbar'
import { SnippetDetailView } from '@/features/public-snippet/snippet-detail-view'
import { useSharedSnippetQuery } from '@/features/snippets/queries'
import { useDocumentTitle } from '@/hooks/use-document-title'

export default function SharePage() {
  const { token } = useParams<{ token: string }>()
  const sharedQuery = useSharedSnippetQuery(token)
  const shared = sharedQuery.data

  useDocumentTitle(shared ? `${shared.snippet.title} · Shared · snip.` : 'Shared snippet · snip.')

  if (sharedQuery.isLoading) {
    return (
      <div className="min-h-screen bg-canvas">
        <PublicTopbar />
        <div className="mx-auto flex h-[60vh] max-w-[1168px] items-center justify-center px-6">
          <div className="flex items-center gap-2 text-[12.5px] text-ink-subtle">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-line-input border-t-brand" />
            Loading shared snippet…
          </div>
        </div>
      </div>
    )
  }

  if (sharedQuery.isError || !shared || !token) {
    return (
      <div className="min-h-screen bg-canvas">
        <PublicTopbar />
        <div className="mx-auto flex max-w-[1168px] items-center justify-center px-6 py-24">
          <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 text-center shadow-card">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF3C7]">
              <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden />
            </span>
            <h1 className="mt-4 text-[16px] font-semibold text-ink">Share link not available</h1>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-subtle">
              {sharedQuery.error instanceof Error
                ? sharedQuery.error.message
                : 'This share link is invalid or has expired.'}
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/">Back to discover</Link>
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <SnippetDetailView
      snippet={shared.snippet}
      shareUrl={`${window.location.origin}/share/${token}`}
      expiresAt={shared.expiresAt}
    />
  )
}

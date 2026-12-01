import { AlertTriangle } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { PublicTopbar } from '@/features/public-snippet/public-topbar'
import { SnippetDetailView } from '@/features/public-snippet/snippet-detail-view'
import { useSnippetBySlugQuery } from '@/features/snippets/queries'
import { useDocumentTitle } from '@/hooks/use-document-title'

export default function PublicSnippetPage() {
  const { slug } = useParams<{ slug: string }>()
  const snippetQuery = useSnippetBySlugQuery(slug)
  const snippet = snippetQuery.data

  useDocumentTitle(snippet ? `${snippet.title} · snip.` : 'Snippet · snip.')

  if (snippetQuery.isLoading) {
    return (
      <div className="min-h-screen bg-canvas">
        <PublicTopbar />
        <div className="mx-auto flex h-[60vh] max-w-[1168px] items-center justify-center px-6">
          <div className="flex items-center gap-2 text-[12.5px] text-ink-subtle">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-line-input border-t-brand" />
            Loading snippet…
          </div>
        </div>
      </div>
    )
  }

  if (snippetQuery.isError || !snippet) {
    return (
      <div className="min-h-screen bg-canvas">
        <PublicTopbar />
        <div className="mx-auto flex max-w-[1168px] items-center justify-center px-6 py-24">
          <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 text-center shadow-card">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF3C7]">
              <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden />
            </span>
            <h1 className="mt-4 text-[16px] font-semibold text-ink">Snippet not available</h1>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-subtle">
              {snippetQuery.error instanceof Error
                ? snippetQuery.error.message
                : 'This snippet may be private or no longer exists.'}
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
      snippet={snippet}
      shareUrl={`${window.location.origin}/s/${snippet.slug}`}
    />
  )
}

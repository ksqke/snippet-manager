import { Compass } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { PublicTopbar } from '@/features/public-snippet/public-topbar'
import { useDocumentTitle } from '@/hooks/use-document-title'

export function NotFoundPage() {
  useDocumentTitle('Page not found · snip.')

  return (
    <div className="min-h-screen bg-canvas">
      <PublicTopbar />
      <main className="mx-auto flex max-w-[1168px] items-center justify-center px-6 py-24">
        <div className="w-full max-w-md rounded-xl border border-line bg-white p-8 text-center shadow-card">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft">
            <Compass className="h-5 w-5 text-brand" aria-hidden />
          </span>
          <p className="mt-5 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-faint">
            404
          </p>
          <h1 className="mt-1 text-[20px] font-semibold text-ink">This page does not exist</h1>
          <p className="mt-2 text-[12.5px] leading-relaxed text-ink-subtle">
            The link may be broken, or the page may have moved. Head back to the library and
            start from the search.
          </p>
          <Button asChild variant="primary" className="mt-6">
            <Link to="/">Back to discover</Link>
          </Button>
        </div>
      </main>
    </div>
  )
}

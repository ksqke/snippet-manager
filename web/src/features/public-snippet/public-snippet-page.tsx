import { AlertTriangle, Copy, Download, Share2, Star } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'

import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { CodeViewer } from '@/features/public-snippet/code-viewer'
import { PublicTopbar } from '@/features/public-snippet/public-topbar'
import { RelatedSnippetCard } from '@/features/public-snippet/related-snippet-card'
import { LanguageBadge } from '@/features/snippets/components/language-badge'
import { TagBadge } from '@/features/snippets/components/tag-badge'
import {
  useAuthorStatsQuery,
  useRelatedSnippetsQuery,
  useSnippetBySlugQuery,
  useToggleStarMutation,
} from '@/features/snippets/queries'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { useDocumentTitle } from '@/hooks/use-document-title'
import {
  codeSize,
  countLines,
  downloadTextFile,
  formatBytes,
  formatCompact,
  formatDate,
  formatRelativeTime,
  snippetFilename,
} from '@/lib/format'
import { getLanguageMeta } from '@/lib/languages'
import { cn } from '@/lib/utils'

function AboutRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-[11.5px]">
      <span className="text-ink-faint">{label}</span>
      <span className="text-right font-medium text-ink-muted">{value}</span>
    </div>
  )
}

export default function PublicSnippetPage() {
  const { slug } = useParams<{ slug: string }>()
  const { toast } = useToast()
  const { copy } = useCopyToClipboard()
  const snippetQuery = useSnippetBySlugQuery(slug)
  const relatedQuery = useRelatedSnippetsQuery(snippetQuery.data)
  const authorStatsQuery = useAuthorStatsQuery(snippetQuery.data?.author.username)
  const toggleStar = useToggleStarMutation()

  const snippet = snippetQuery.data
  const meta = snippet ? getLanguageMeta(snippet.language) : null
  const shareUrl = snippet ? `${window.location.origin}/s/${snippet.slug}` : ''
  const related = relatedQuery.data ?? []
  const primaryTag = snippet?.tags[0]

  useDocumentTitle(snippet ? `${snippet.title} · snip.` : 'Snippet · snip.')

  async function handleCopyCode() {
    if (!snippet) return
    await copy(snippet.code)
    toast({ title: 'Code copied', variant: 'success' })
  }

  function handleDownload() {
    if (!snippet || !meta) return
    downloadTextFile(snippetFilename(snippet.title, meta.extension), snippet.code)
    toast({ title: 'Download started', variant: 'success' })
  }

  async function handleShare() {
    if (!snippet) return
    const url = `${window.location.origin}/s/${snippet.slug}`

    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: snippet.title,
          text: snippet.description,
          url,
        })
        return
      } catch {
        return
      }
    }

    await copy(url)
    toast({ title: 'Link copied', variant: 'success' })
  }

  async function handleCopyLink() {
    await copy(shareUrl)
    toast({ title: 'Link copied', variant: 'success' })
  }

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

  if (snippetQuery.isError || !snippet || !meta) {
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

  const authorStats = authorStatsQuery.data ?? { snippets: 0, stars: 0 }

  return (
    <div className="min-h-screen bg-canvas">
      <PublicTopbar />

      <main className="mx-auto w-full max-w-[1168px] px-6 pb-16 pt-8">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[11.5px]">
          <Link to="/" className="text-ink-faint transition-colors hover:text-ink-muted">
            Explore
          </Link>
          <span aria-hidden className="text-ink-ghost">
            /
          </span>
          <Link
            to={`/?language=${snippet.language}`}
            className="text-ink-faint transition-colors hover:text-ink-muted"
          >
            {meta.label}
          </Link>
          <span aria-hidden className="text-ink-ghost">
            /
          </span>
          <span className="truncate text-ink-subtle">{snippet.title}</span>
        </nav>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar user={snippet.author} size="md" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold text-ink">{snippet.author.name}</p>
              <p className="truncate text-[12px] text-ink-faint">
                @{snippet.author.username} · Updated {formatDate(snippet.updatedAt)}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              onClick={handleDownload}
              aria-label="Download snippet"
              title="Download snippet"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void handleShare()}>
              <Share2 className="h-3.5 w-3.5" />
              Share
            </Button>
            <Button variant="secondary" size="sm" onClick={() => void handleCopyCode()}>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </Button>
            <Button
              variant="secondary"
              size="sm"
              aria-pressed={snippet.starredByMe}
              aria-label={snippet.starredByMe ? 'Remove star' : 'Star snippet'}
              disabled={toggleStar.isPending}
              onClick={() => toggleStar.mutate(snippet.slug)}
              className={cn(
                'min-w-[92px] gap-1.5',
                snippet.starredByMe && 'border-brand/20 bg-brand-soft text-brand',
              )}
            >
              <Star
                className={cn('h-3.5 w-3.5', snippet.starredByMe && 'fill-current')}
              />
              {snippet.stars}
            </Button>
          </div>
        </div>

        <h1 className="mt-3 text-[30px] font-semibold leading-[1.3] tracking-[-0.015em] text-ink">
          {snippet.title}
        </h1>
        <p className="mt-3 max-w-[740px] whitespace-pre-line text-[15px] leading-[1.55] text-ink-muted">
          {snippet.description || 'No description yet.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link to={`/?language=${snippet.language}`}>
            <LanguageBadge language={snippet.language} className="h-[26px] px-3" />
          </Link>
          {snippet.tags.map((tag) => (
            <Link key={tag} to={`/?tags=${encodeURIComponent(tag)}`}>
              <TagBadge tag={tag} className="h-[26px] px-3" />
            </Link>
          ))}
          {snippet.visibility === 'private' ? (
            <span className="inline-flex h-[26px] items-center rounded-full border border-line bg-white px-3 text-[12px] font-semibold text-ink-subtle">
              Private
            </span>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_304px]">
          <CodeViewer snippet={snippet} />

          <div className="flex flex-col gap-5">
            <section className="flex min-h-[132px] flex-col rounded-xl border border-line bg-white p-4 shadow-card">
              <div className="flex items-start gap-3">
                <Avatar user={snippet.author} size="lg" />
                <div className="min-w-0">
                  <h2 className="truncate text-[13px] font-semibold text-ink">
                    {snippet.author.name}
                  </h2>
                  <p className="truncate text-[12px] text-ink-faint">@{snippet.author.username}</p>
                </div>
              </div>
              <div className="mt-6 flex items-center justify-between gap-3 text-[11.5px]">
                <span className="text-ink-faint">
                  {authorStats.snippets} snippets · {formatCompact(authorStats.stars)} stars
                </span>
                <Link
                  to={`/?author=${snippet.author.username}`}
                  className="shrink-0 font-semibold text-brand transition-colors hover:text-brand-hover"
                >
                  View snippets →
                </Link>
              </div>
            </section>

            <section className="rounded-xl border border-line bg-white p-4 shadow-card">
              <h2 className="text-[12px] font-semibold text-ink">About this snippet</h2>
              <div className="mt-3 space-y-2.5">
                <AboutRow label="Language" value={meta.label} />
                <AboutRow label="Updated" value={formatRelativeTime(snippet.updatedAt)} />
                <AboutRow
                  label="Visibility"
                  value={snippet.visibility === 'public' ? 'Public' : 'Private'}
                />
                <AboutRow
                  label="Size"
                  value={`${formatBytes(codeSize(snippet.code))} · ${countLines(snippet.code)} lines`}
                />
              </div>
            </section>

            <section className="rounded-xl border border-line bg-white p-4 shadow-card">
              <h2 className="text-[12px] font-semibold text-ink">Share this snippet</h2>
              <div className="mt-3 flex gap-2">
                <input
                  readOnly
                  value={shareUrl}
                  aria-label="Share link"
                  onFocus={(event) => event.currentTarget.select()}
                  className="h-8 min-w-0 flex-1 rounded-lg border-[1.5px] border-line-input bg-white px-2.5 text-[11px] text-ink-muted outline-none focus:border-brand"
                />
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleCopyLink()}
                  className="h-8 shrink-0 px-2.5"
                >
                  Copy
                </Button>
              </div>
              <p className="mt-2.5 text-[10.5px] text-ink-faint">
                {snippet.visibility === 'public'
                  ? 'Anyone with the link can view this snippet.'
                  : 'Only you can view this private snippet.'}
              </p>
            </section>
          </div>
        </div>

        {relatedQuery.isPending || related.length > 0 ? (
          <section className="mt-7" aria-labelledby="related-snippets-title">
            <div className="flex items-center justify-between gap-4">
              <h2 id="related-snippets-title" className="text-[16px] font-semibold text-ink">
                {primaryTag ? `More in #${primaryTag}` : 'Related snippets'}
              </h2>
              <Link
                to={primaryTag ? `/?tags=${encodeURIComponent(primaryTag)}` : '/'}
                className="text-[11.5px] font-semibold text-brand transition-colors hover:text-brand-hover"
              >
                View all →
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedQuery.isPending
                ? Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={index} className="h-[128px] rounded-xl" />
                  ))
                : related.map((snippet) => (
                    <RelatedSnippetCard key={snippet.id} snippet={snippet} />
                  ))}
            </div>
          </section>
        ) : null}
      </main>
    </div>
  )
}

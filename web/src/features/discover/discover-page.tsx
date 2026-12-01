import { AlertTriangle, SearchX } from 'lucide-react'
import { useMemo, useRef } from 'react'

import { AuthGate } from '@/components/auth/auth-gate'
import { Button } from '@/components/ui/button'
import { SnippetCardSkeleton } from '@/features/snippets/components/snippet-card-skeleton'
import { useAuthStore } from '@/features/auth/auth-store'
import { FilterPanel } from '@/features/discover/filter-panel'
import { ResultsToolbar } from '@/features/discover/results-toolbar'
import { SearchBar } from '@/features/discover/search-bar'
import { useDiscoverFilters } from '@/features/discover/use-discover-filters'
import { SnippetCard } from '@/features/snippets/components/snippet-card'
import {
  useSnippetsQuery,
  useViewerStatsQuery,
} from '@/features/snippets/queries'
import { useDebouncedValue } from '@/hooks/use-debounced-value'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useHotkey } from '@/hooks/use-hotkey'
import { getLanguageMeta } from '@/lib/languages'
import { cn } from '@/lib/utils'
import type { ScopeKey, SnippetFilters } from '@/types'

const scopeCopy: Record<ScopeKey, { title: string; subtitle: string }> = {
  all: {
    title: 'Discover snippets',
    subtitle: 'Public snippets from the community, searchable down to the code.',
  },
  mine: {
    title: 'My snippets',
    subtitle: 'Everything you have saved — private drafts and public snippets.',
  },
  starred: {
    title: 'Starred snippets',
    subtitle: 'Snippets you starred for later.',
  },
}

export function DiscoverPage() {
  const { filters, hasActiveFilters, setQuery, setLanguage, setSort, toggleTag, clearFilters } =
    useDiscoverFilters()
  const searchInputRef = useRef<HTMLInputElement>(null)
  const debouncedQuery = useDebouncedValue(filters.q, 300)
  const statsQuery = useViewerStatsQuery()
  const authStatus = useAuthStore((state) => state.status)

  const queryFilters = useMemo<SnippetFilters>(
    () => ({
      q: debouncedQuery,
      language: filters.language,
      tags: filters.tags,
      sort: filters.sort,
      scope: filters.scope,
      author: filters.author,
    }),
    [
      debouncedQuery,
      filters.language,
      filters.tags,
      filters.sort,
      filters.scope,
      filters.author,
    ],
  )

  const snippetsQuery = useSnippetsQuery(queryFilters)
  const copy = scopeCopy[filters.scope]
  const items = snippetsQuery.data?.pages.flatMap((page) => page.items) ?? []
  const total = snippetsQuery.data?.pages[0]?.total ?? 0
  const isInitialLoading = snippetsQuery.isPending && items.length === 0
  const isFiltering = snippetsQuery.isFetching && !snippetsQuery.isFetchingNextPage
  const hasError = snippetsQuery.isError && items.length === 0

  const context = [
    filters.language === 'all' ? null : `in ${getLanguageMeta(filters.language).label}`,
    ...filters.tags.map((tag) => `#${tag}`),
    filters.author ? `by @${filters.author}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  useDocumentTitle(`${copy.title} · snip.`)
  useHotkey('mod+k', (event) => {
    event.preventDefault()
    searchInputRef.current?.focus()
  })

  const subtitle =
    filters.scope === 'all' && statsQuery.data
      ? `${statsQuery.data.publicSnippets} public ${
          statsQuery.data.publicSnippets === 1 ? 'snippet' : 'snippets'
        } across ${statsQuery.data.languages} ${
          statsQuery.data.languages === 1 ? 'language' : 'languages'
        }.`
      : copy.subtitle

  if (filters.scope !== 'all' && authStatus === 'anonymous') {
    return (
      <div className="pt-[22px]">
        <header>
          <h1 className="text-[26px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
            {copy.title}
          </h1>
          <p className="mt-1 text-[13px] leading-[1.4] text-ink-subtle">{subtitle}</p>
        </header>
        <div className="mt-6">
          <AuthGate
            title={
              filters.scope === 'mine'
                ? 'Sign in to see your snippets'
                : 'Sign in to see your starred snippets'
            }
            description={
              filters.scope === 'mine'
                ? 'Your private and public snippets live in your account.'
                : 'Stars are tied to your account, so sign in to see them here.'
            }
          />
        </div>
      </div>
    )
  }

  if (filters.scope !== 'all' && authStatus === 'loading') {
    return (
      <div className="pt-[22px]">
        <header>
          <h1 className="text-[26px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
            {copy.title}
          </h1>
          <p className="mt-1 text-[13px] leading-[1.4] text-ink-subtle">{subtitle}</p>
        </header>
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SnippetCardSkeleton key={index} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="pt-[22px]">
      <header>
        <h1 className="text-[26px] font-semibold leading-[1.3] tracking-[-0.01em] text-ink">
          {copy.title}
        </h1>
        <p className="mt-1 text-[13px] leading-[1.4] text-ink-subtle">{subtitle}</p>
      </header>

      <SearchBar
        ref={searchInputRef}
        value={filters.q}
        onChange={setQuery}
        className="mt-4"
      />

      <div className="mt-4">
        <FilterPanel
          filters={filters}
          hasActiveFilters={hasActiveFilters}
          onLanguageChange={setLanguage}
          onToggleTag={toggleTag}
          onClear={clearFilters}
        />
      </div>

      <div className="mt-5">
        <ResultsToolbar
          total={total}
          query={filters.q.trim()}
          context={context}
          sort={filters.sort}
          onSortChange={setSort}
        />
      </div>

      {hasError ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-line bg-white px-6 py-16 text-center shadow-card">
          <AlertTriangle className="h-6 w-6 text-amber-600" aria-hidden />
          <h2 className="mt-3 text-[15px] font-semibold text-ink">Could not load snippets</h2>
          <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-subtle">
            Something went wrong while querying the library. Try again in a moment.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => void snippetsQuery.refetch()}>
            Retry
          </Button>
        </div>
      ) : isInitialLoading ? (
        <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <SnippetCardSkeleton key={index} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-line-input bg-white px-6 py-20 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F4F4F5]">
            <SearchX className="h-5 w-5 text-ink-subtle" aria-hidden />
          </span>
          <h2 className="mt-4 text-[15px] font-semibold text-ink">No snippets found</h2>
          <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-subtle">
            Try a different search term, or clear the filters to browse the full library.
          </p>
          {hasActiveFilters ? (
            <Button variant="outline" className="mt-4" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <div
            className={cn(
              'mt-5 grid grid-cols-1 gap-5 transition-opacity md:grid-cols-2 xl:grid-cols-3',
              isFiltering && 'opacity-60',
            )}
          >
            {items.map((snippet) => (
              <SnippetCard key={snippet.id} snippet={snippet} />
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11.5px] text-ink-faint">
              Showing 1–{items.length} of {total} snippets
            </p>
            {snippetsQuery.hasNextPage ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => void snippetsQuery.fetchNextPage()}
                disabled={snippetsQuery.isFetchingNextPage}
              >
                {snippetsQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  )
}

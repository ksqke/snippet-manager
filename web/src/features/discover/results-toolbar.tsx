import { Select } from '@/components/ui/select'
import type { SortKey } from '@/types'

interface ResultsToolbarProps {
  total: number
  query: string
  context: string
  sort: SortKey
  onSortChange: (sort: SortKey) => void
}

export function ResultsToolbar({
  total,
  query,
  context,
  sort,
  onSortChange,
}: ResultsToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
      <h2 className="text-sm font-semibold text-ink" aria-live="polite">
        {total} {total === 1 ? 'result' : 'results'}
      </h2>
      {query ? (
        <p className="min-w-0 truncate text-sm text-ink-muted">for “{query}”</p>
      ) : null}
      {context ? <p className="text-xs text-ink-faint">{context}</p> : null}

      <div className="ml-auto w-[148px]">
        <label className="sr-only" htmlFor="results-sort">
          Sort results
        </label>
        <Select
          id="results-sort"
          value={sort}
          onChange={(event) => onSortChange(event.target.value as SortKey)}
          className="h-9 text-xs"
        >
          <option value="best">Best match</option>
          <option value="newest">Newest</option>
          <option value="stars">Most starred</option>
        </Select>
      </div>
    </div>
  )
}

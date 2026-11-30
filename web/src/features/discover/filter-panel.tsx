import { useTagsQuery } from '@/features/snippets/queries'
import { TagBadge } from '@/features/snippets/components/tag-badge'
import { getLanguageMeta, languageFilterOptions } from '@/lib/languages'
import { cn } from '@/lib/utils'
import type { LanguageKey, SnippetFilters } from '@/types'

const featuredTags = [
  'react',
  'hooks',
  'performance',
  'async',
  'utils',
  'forms',
  'ssr',
  'state',
]

interface FilterPanelProps {
  filters: SnippetFilters
  hasActiveFilters: boolean
  onLanguageChange: (language: LanguageKey | 'all') => void
  onToggleTag: (tag: string) => void
  onClear: () => void
}

export function FilterPanel({
  filters,
  hasActiveFilters,
  onLanguageChange,
  onToggleTag,
  onClear,
}: FilterPanelProps) {
  const tagsQuery = useTagsQuery()
  const tagsByName = new Map(tagsQuery.data?.map((tag) => [tag.name, tag]) ?? [])

  return (
    <section
      aria-label="Search filters"
      className="overflow-hidden rounded-xl border border-line bg-white shadow-card"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 px-4 py-3.5">
        <span className="w-16 shrink-0 text-[12px] font-medium text-ink-subtle">Language</span>

        <div className="flex flex-wrap items-center gap-2">
          {languageFilterOptions().map((option) => {
            const active = filters.language === option.key

            if (option.key === 'all') {
              return (
                <button
                  key="all"
                  type="button"
                  aria-pressed={active}
                  onClick={() => onLanguageChange('all')}
                  className={cn(
                    'inline-flex h-[28px] items-center rounded-full px-3 text-[12px] font-bold tracking-[0.03em] transition-colors',
                    active
                      ? 'bg-ink text-white'
                      : 'bg-[rgba(113,113,122,0.14)] text-[#63636B] hover:bg-[rgba(113,113,122,0.2)]',
                  )}
                >
                  All
                </button>
              )
            }

            const meta = getLanguageMeta(option.key)
            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={active}
                onClick={() => onLanguageChange(option.key)}
                className={cn(
                  'inline-flex h-[28px] items-center rounded-full px-3 text-[12px] font-bold tracking-[0.03em] transition-colors',
                  active ? 'bg-ink text-white' : 'hover:brightness-[0.97]',
                )}
                style={
                  active
                    ? undefined
                    : {
                        background: meta.badge.background,
                        color: meta.badge.color,
                      }
                }
              >
                {meta.label}
              </button>
            )
          })}
        </div>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onClear}
            className="ml-auto text-[12px] font-medium text-brand transition-colors hover:text-brand-hover"
          >
            Clear all
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2.5 border-t border-line-soft px-4 py-2">
        <span className="w-16 shrink-0 text-[12px] font-medium text-ink-subtle">Tags</span>

        <div className="flex flex-wrap items-center gap-2">
          {featuredTags.map((tag) => (
            <button
              key={tag}
              type="button"
              aria-pressed={filters.tags.includes(tag)}
              onClick={() => onToggleTag(tag)}
              className="rounded-full transition-transform hover:scale-[1.02]"
            >
              <TagBadge tag={tag} selected={filters.tags.includes(tag)} />
              <span className="sr-only">
                {tagsByName.get(tag)?.count ?? 0} snippets tagged {tag}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

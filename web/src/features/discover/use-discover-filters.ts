import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

import { LANGUAGE_KEYS } from '@/lib/languages'
import type { LanguageKey, ScopeKey, SnippetFilters, SortKey } from '@/types'

const SCOPES: ScopeKey[] = ['all', 'mine', 'starred']
const SORTS: SortKey[] = ['best', 'newest', 'stars']

export function useDiscoverFilters() {
  const [searchParams, setSearchParams] = useSearchParams()

  const filters = useMemo<SnippetFilters>(() => {
    const languageParam = searchParams.get('language')
    const language = LANGUAGE_KEYS.includes(languageParam as LanguageKey)
      ? (languageParam as LanguageKey)
      : 'all'
    const sortParam = searchParams.get('sort')
    const sort = SORTS.includes(sortParam as SortKey) ? (sortParam as SortKey) : 'best'
    const scopeParam = searchParams.get('scope')
    const scope = SCOPES.includes(scopeParam as ScopeKey) ? (scopeParam as ScopeKey) : 'all'
    const tags = (searchParams.get('tags') ?? '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean)

    return {
      q: searchParams.get('q') ?? '',
      language,
      tags,
      sort,
      scope,
      author: searchParams.get('author') ?? undefined,
    }
  }, [searchParams])

  const update = useCallback(
    (patch: Partial<SnippetFilters>) => {
      setSearchParams(
        (previous) => {
          const next = new URLSearchParams(previous)

          if ('q' in patch) {
            if (patch.q?.trim()) next.set('q', patch.q)
            else next.delete('q')
          }

          if ('language' in patch) {
            if (patch.language && patch.language !== 'all') next.set('language', patch.language)
            else next.delete('language')
          }

          if ('tags' in patch) {
            if (patch.tags && patch.tags.length > 0) next.set('tags', patch.tags.join(','))
            else next.delete('tags')
          }

          if ('sort' in patch) {
            if (patch.sort && patch.sort !== 'best') next.set('sort', patch.sort)
            else next.delete('sort')
          }

          if ('scope' in patch) {
            if (patch.scope && patch.scope !== 'all') next.set('scope', patch.scope)
            else next.delete('scope')
          }

          if ('author' in patch) {
            if (patch.author) next.set('author', patch.author)
            else next.delete('author')
          }

          return next
        },
        { replace: true },
      )
    },
    [setSearchParams],
  )

  const setQuery = useCallback((q: string) => update({ q }), [update])
  const setLanguage = useCallback(
    (language: LanguageKey | 'all') => update({ language }),
    [update],
  )
  const setSort = useCallback((sort: SortKey) => update({ sort }), [update])

  const toggleTag = useCallback(
    (tag: string) => {
      const nextTags = filters.tags.includes(tag)
        ? filters.tags.filter((current) => current !== tag)
        : [...filters.tags, tag]
      update({ tags: nextTags })
    },
    [filters.tags, update],
  )

  const clearFilters = useCallback(() => {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous)
        next.delete('q')
        next.delete('language')
        next.delete('tags')
        next.delete('sort')
        next.delete('author')
        return next
      },
      { replace: true },
    )
  }, [setSearchParams])

  const hasActiveFilters =
    filters.q.trim().length > 0 ||
    filters.language !== 'all' ||
    filters.tags.length > 0 ||
    filters.sort !== 'best' ||
    Boolean(filters.author)

  return {
    filters,
    hasActiveFilters,
    setQuery,
    setLanguage,
    setSort,
    toggleTag,
    clearFilters,
  }
}

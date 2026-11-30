import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import {
  createSnippet,
  deleteSnippet,
  getAuthorStats,
  getRelatedSnippets,
  getSnippetById,
  getSnippetBySlug,
  getTags,
  getViewerStats,
  searchSnippets,
  toggleStar,
  updateSnippet,
} from '@/services/snippets'
import type { Snippet, SnippetFilters, SnippetInput } from '@/types'

export const snippetKeys = {
  all: ['snippets'] as const,
  lists: () => [...snippetKeys.all, 'list'] as const,
  list: (filters: SnippetFilters) => [...snippetKeys.lists(), filters] as const,
  details: () => [...snippetKeys.all, 'detail'] as const,
  detailBySlug: (slug: string) => [...snippetKeys.details(), 'slug', slug] as const,
  detailById: (id: string) => [...snippetKeys.details(), 'id', id] as const,
  related: (id: string) => [...snippetKeys.all, 'related', id] as const,
  tags: ['tags'] as const,
  viewerStats: ['viewer-stats'] as const,
  authorStats: (username: string) => ['author-stats', username] as const,
}

export function useSnippetsQuery(filters: SnippetFilters) {
  return useInfiniteQuery({
    queryKey: snippetKeys.list(filters),
    queryFn: ({ pageParam, signal }) =>
      searchSnippets({ ...filters, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  })
}

export function useSnippetBySlugQuery(slug: string | undefined) {
  return useQuery({
    queryKey: snippetKeys.detailBySlug(slug ?? ''),
    queryFn: () => getSnippetBySlug(slug ?? ''),
    enabled: Boolean(slug),
  })
}

export function useSnippetByIdQuery(id: string | undefined) {
  return useQuery({
    queryKey: snippetKeys.detailById(id ?? ''),
    queryFn: () => getSnippetById(id ?? ''),
    enabled: Boolean(id),
  })
}

export function useTagsQuery() {
  return useQuery({
    queryKey: snippetKeys.tags,
    queryFn: getTags,
    staleTime: Infinity,
  })
}

export function useViewerStatsQuery() {
  return useQuery({
    queryKey: snippetKeys.viewerStats,
    queryFn: getViewerStats,
    staleTime: 60_000,
  })
}

export function useAuthorStatsQuery(username: string | undefined) {
  return useQuery({
    queryKey: snippetKeys.authorStats(username ?? ''),
    queryFn: () => getAuthorStats(username ?? ''),
    enabled: Boolean(username),
  })
}

export function useRelatedSnippetsQuery(snippet: Snippet | undefined) {
  return useQuery({
    queryKey: snippetKeys.related(snippet?.id ?? ''),
    queryFn: () => getRelatedSnippets(snippet as Snippet),
    enabled: Boolean(snippet),
    staleTime: 60_000,
  })
}

export function useSaveSnippetMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SnippetInput }) =>
      id ? updateSnippet(id, input) : createSnippet(input),
    onSuccess: (snippet) => {
      queryClient.setQueryData(snippetKeys.detailBySlug(snippet.slug), snippet)
      queryClient.setQueryData(snippetKeys.detailById(snippet.id), snippet)
      void queryClient.invalidateQueries({ queryKey: snippetKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: snippetKeys.viewerStats })
    },
  })
}

export function useDeleteSnippetMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id }: { id: string; slug: string }) => deleteSnippet(id),
    onSuccess: (_result, { id, slug }) => {
      queryClient.removeQueries({ queryKey: snippetKeys.detailById(id) })
      queryClient.removeQueries({ queryKey: snippetKeys.detailBySlug(slug) })
      void queryClient.invalidateQueries({ queryKey: snippetKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: snippetKeys.viewerStats })
    },
  })
}

export function useToggleStarMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (slug: string) => toggleStar(slug),
    onMutate: async (slug) => {
      await queryClient.cancelQueries({ queryKey: snippetKeys.detailBySlug(slug) })
      const previous = queryClient.getQueryData<Snippet>(snippetKeys.detailBySlug(slug))

      if (previous) {
        queryClient.setQueryData<Snippet>(snippetKeys.detailBySlug(slug), {
          ...previous,
          starredByMe: !previous.starredByMe,
          stars: Math.max(0, previous.stars + (previous.starredByMe ? -1 : 1)),
        })
      }

      return { previous }
    },
    onError: (_error, slug, context) => {
      if (context?.previous) {
        queryClient.setQueryData(snippetKeys.detailBySlug(slug), context.previous)
      }
    },
    onSuccess: (snippet) => {
      queryClient.setQueryData(snippetKeys.detailBySlug(snippet.slug), snippet)
      queryClient.setQueryData(snippetKeys.detailById(snippet.id), snippet)
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: snippetKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: snippetKeys.viewerStats })
    },
  })
}

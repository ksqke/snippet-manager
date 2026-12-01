import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { useToast } from '@/components/ui/toast'
import { useAuthStore } from '@/features/auth/auth-store'
import {
  createSnippet,
  deleteSnippet,
  getAuthorStats,
  getRelatedSnippets,
  getSnippetById,
  getSnippetBySlug,
  getSharedSnippet,
  getTags,
  getViewerStats,
  searchSnippets,
  toggleStar,
  updateSnippet,
} from '@/services/snippets'
import type { Snippet, SnippetFilters, SnippetInput, StarResult } from '@/types'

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
  share: (token: string) => ['share', token] as const,
}

export function useSnippetsQuery(filters: SnippetFilters) {
  const authStatus = useAuthStore((state) => state.status)
  const viewerID = useAuthStore((state) => state.account?.id ?? 'anonymous')

  return useInfiniteQuery({
    queryKey: [...snippetKeys.list(filters), viewerID],
    queryFn: ({ pageParam, signal }) =>
      searchSnippets({ ...filters, cursor: pageParam }, signal),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
    enabled: filters.scope === 'all' || authStatus === 'authenticated',
  })
}

export function useSnippetBySlugQuery(slug: string | undefined) {
  const authStatus = useAuthStore((state) => state.status)

  return useQuery({
    queryKey: snippetKeys.detailBySlug(slug ?? ''),
    queryFn: () => getSnippetBySlug(slug ?? ''),
    enabled: Boolean(slug) && authStatus !== 'loading',
  })
}

export function useSnippetByIdQuery(id: string | undefined) {
  const authStatus = useAuthStore((state) => state.status)

  return useQuery({
    queryKey: snippetKeys.detailById(id ?? ''),
    queryFn: () => getSnippetById(id ?? ''),
    enabled: Boolean(id) && authStatus === 'authenticated',
  })
}

export function useTagsQuery() {
  const authStatus = useAuthStore((state) => state.status)
  const viewerID = useAuthStore((state) => state.account?.id ?? 'anonymous')

  return useQuery({
    queryKey: [...snippetKeys.tags, viewerID],
    queryFn: getTags,
    enabled: authStatus !== 'loading',
    staleTime: 60_000,
  })
}

export function useViewerStatsQuery() {
  const authStatus = useAuthStore((state) => state.status)
  const viewerID = useAuthStore((state) => state.account?.id ?? 'anonymous')

  return useQuery({
    queryKey: [...snippetKeys.viewerStats, viewerID],
    queryFn: getViewerStats,
    enabled: authStatus !== 'loading',
    staleTime: 30_000,
  })
}

export function useSharedSnippetQuery(token: string | undefined) {
  return useQuery({
    queryKey: snippetKeys.share(token ?? ''),
    queryFn: () => getSharedSnippet(token ?? ''),
    enabled: Boolean(token),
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
      void queryClient.invalidateQueries({ queryKey: snippetKeys.tags })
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
      void queryClient.invalidateQueries({ queryKey: snippetKeys.tags })
    },
  })
}

interface ToggleStarVariables {
  id: string
  slug: string
}

export function useToggleStarMutation() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  return useMutation<StarResult, Error, ToggleStarVariables, { previous?: Snippet }>({
    mutationFn: ({ id }) => toggleStar(id),
    onMutate: async ({ slug }) => {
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
    onError: (error, { slug }, context) => {
      if (context?.previous) {
        queryClient.setQueryData(snippetKeys.detailBySlug(slug), context.previous)
      }
      toast({
        title: 'Could not update the star',
        description: error.message || 'Try again in a moment.',
        variant: 'error',
      })
    },
    onSuccess: (result, { id, slug }) => {
      queryClient.setQueryData<Snippet>(snippetKeys.detailBySlug(slug), (current) =>
        current ? { ...current, starredByMe: result.starred, stars: result.stars } : current,
      )
      queryClient.setQueryData<Snippet>(snippetKeys.detailById(id), (current) =>
        current ? { ...current, starredByMe: result.starred, stars: result.stars } : current,
      )
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: snippetKeys.lists() })
      void queryClient.invalidateQueries({ queryKey: snippetKeys.viewerStats })
      void queryClient.invalidateQueries({ queryKey: snippetKeys.tags })
      void queryClient.invalidateQueries({ queryKey: ['share'] })
    },
  })
}

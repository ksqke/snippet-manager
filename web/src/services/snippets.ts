import { apiRequest, ApiError } from '@/lib/api-client'
import { normalizeLanguage } from '@/lib/languages'
import { userFromApi } from '@/lib/users'
import type {
  ApiAuthorStats,
  ApiShareLink,
  ApiShareResolved,
  ApiSnippet,
  ApiSnippetPage,
  ApiStarResult,
  ApiTagList,
  ApiViewerStats,
  AuthorStats,
  Snippet,
  SnippetInput,
  SnippetPage,
  SnippetSearchParams,
  StarResult,
  Tag,
  ViewerStats,
} from '@/types'

export { ApiError }

function mapSnippet(snippet: ApiSnippet): Snippet {
  return {
    id: snippet.id,
    slug: snippet.slug,
    title: snippet.title,
    description: snippet.description,
    code: snippet.code,
    language: normalizeLanguage(snippet.language),
    visibility: snippet.visibility === 'private' ? 'private' : 'public',
    tags: [...snippet.tags],
    author: userFromApi(snippet.author),
    createdAt: snippet.created_at,
    updatedAt: snippet.updated_at,
    stars: snippet.stars,
    starredByMe: snippet.starred,
  }
}

export async function searchSnippets(
  params: SnippetSearchParams,
  signal?: AbortSignal,
): Promise<SnippetPage> {
  const search = new URLSearchParams()
  if (params.q.trim()) search.set('q', params.q.trim())
  if (params.language !== 'all') search.set('language', params.language)
  if (params.tags.length > 0) search.set('tags', params.tags.join(','))
  if (params.author) search.set('author', params.author)
  search.set('sort', params.sort)
  search.set('scope', params.scope)
  search.set('limit', String(params.limit ?? 6))
  if (params.cursor) search.set('cursor', params.cursor)

  const page = await apiRequest<ApiSnippetPage>(`/snippets?${search.toString()}`, {
    signal,
  })

  return {
    items: page.items.map(mapSnippet),
    nextCursor: page.next_cursor,
    total: page.total,
  }
}

export async function getSnippetBySlug(slug: string): Promise<Snippet> {
  const snippet = await apiRequest<ApiSnippet>(`/snippets/${encodeURIComponent(slug)}`)
  return mapSnippet(snippet)
}

export async function getSnippetById(id: string): Promise<Snippet> {
  const snippet = await apiRequest<ApiSnippet>(`/snippets/${encodeURIComponent(id)}`)
  return mapSnippet(snippet)
}

export async function getTags(): Promise<Tag[]> {
  const response = await apiRequest<ApiTagList>('/tags?limit=50')
  return response.tags.map((tag) => ({ ...tag }))
}

export async function getViewerStats(): Promise<ViewerStats> {
  const stats = await apiRequest<ApiViewerStats>('/stats')
  return {
    mySnippets: stats.my_snippets,
    starred: stats.starred,
    publicSnippets: stats.public_snippets,
    languages: stats.languages,
  }
}

export async function getAuthorStats(username: string): Promise<AuthorStats> {
  const stats = await apiRequest<ApiAuthorStats>(
    `/users/${encodeURIComponent(username)}/stats`,
  )
  return { snippets: stats.snippets, stars: stats.stars }
}

export async function getRelatedSnippets(snippet: Snippet, limit = 3): Promise<Snippet[]> {
  const found = new Map<string, Snippet>()

  if (snippet.tags.length > 0) {
    try {
      const page = await searchSnippets({
        q: '',
        language: 'all',
        tags: snippet.tags.slice(0, 3),
        sort: 'stars',
        scope: 'all',
        limit: 10,
      })
      for (const candidate of page.items) {
        if (candidate.id !== snippet.id) found.set(candidate.id, candidate)
      }
    } catch {
      // Fall through to the language-based fallback.
    }
  }

  if (found.size < limit) {
    try {
      const page = await searchSnippets({
        q: '',
        language: snippet.language,
        tags: [],
        sort: 'stars',
        scope: 'all',
        limit: 10,
      })
      for (const candidate of page.items) {
        if (candidate.id !== snippet.id) found.set(candidate.id, candidate)
      }
    } catch {
      // Return whatever the tag query found.
    }
  }

  return [...found.values()].slice(0, limit)
}

export async function createSnippet(input: SnippetInput): Promise<Snippet> {
  const snippet = await apiRequest<ApiSnippet>('/snippets', {
    method: 'POST',
    body: input,
  })
  return mapSnippet(snippet)
}

export async function updateSnippet(id: string, input: SnippetInput): Promise<Snippet> {
  const snippet = await apiRequest<ApiSnippet>(`/snippets/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: input,
  })
  return mapSnippet(snippet)
}

export async function deleteSnippet(id: string): Promise<void> {
  await apiRequest<void>(`/snippets/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  })
}

export async function toggleStar(id: string): Promise<StarResult> {
  const result = await apiRequest<ApiStarResult>(
    `/snippets/${encodeURIComponent(id)}/star`,
    { method: 'POST' },
  )
  return { starred: result.starred, stars: result.stars }
}

export async function createShareLink(
  snippetId: string,
  expiresInHours = 168,
): Promise<{ url: string; token: string; expiresAt: string }> {
  const link = await apiRequest<ApiShareLink>(
    `/snippets/${encodeURIComponent(snippetId)}/share`,
    {
      method: 'POST',
      body: { expires_in_hours: expiresInHours },
    },
  )
  return { url: link.url, token: link.token, expiresAt: link.expires_at }
}

export async function getSharedSnippet(
  token: string,
): Promise<{ snippet: Snippet; expiresAt: string }> {
  const response = await apiRequest<ApiShareResolved>(
    `/share/${encodeURIComponent(token)}`,
  )
  return { snippet: mapSnippet(response.snippet), expiresAt: response.expires_at }
}

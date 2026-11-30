import { currentUser, mockSnippets, tags as mockTags } from '@/data/mock-data'
import { slugify } from '@/lib/format'
import type {
  AuthorStats,
  Snippet,
  SnippetInput,
  SnippetPage,
  SnippetSearchParams,
  Tag,
  ViewerStats,
} from '@/types'

const PAGE_SIZE = 6
const NETWORK_DELAY = 180

const store: Snippet[] = mockSnippets.map((snippet) => cloneSnippet(snippet))

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 500,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

function cloneSnippet(snippet: Snippet): Snippet {
  return {
    ...snippet,
    author: { ...snippet.author },
    tags: [...snippet.tags],
  }
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'))
      return
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)

    function onAbort() {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    }

    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

function matchesQuery(snippet: Snippet, query: string) {
  if (!query) return true
  const haystack =
    `${snippet.title} ${snippet.description} ${snippet.code} ${snippet.tags.join(' ')}`.toLowerCase()
  return haystack.includes(query)
}

function scoreSnippet(snippet: Snippet, query: string) {
  if (!query) return snippet.stars

  const title = snippet.title.toLowerCase()
  const description = snippet.description.toLowerCase()
  const tags = snippet.tags.join(' ').toLowerCase()

  return (
    (title.startsWith(query) ? 6 : title.includes(query) ? 4 : 0) +
    (tags.includes(query) ? 2 : 0) +
    (description.includes(query) ? 1 : 0) +
    snippet.stars / 1000
  )
}

export async function searchSnippets(
  params: SnippetSearchParams,
  signal?: AbortSignal,
): Promise<SnippetPage> {
  await wait(NETWORK_DELAY, signal)

  const query = params.q.trim().toLowerCase()
  const limit = params.limit ?? PAGE_SIZE
  const offset = params.cursor ? Number(params.cursor) : 0

  let items = store.filter((snippet) => {
    if (params.scope === 'mine') return snippet.author.id === currentUser.id
    if (params.scope === 'starred') return snippet.starredByMe
    return snippet.visibility === 'public'
  })

  if (params.scope === 'all' && params.author) {
    items = items.filter((snippet) => snippet.author.username === params.author)
  }

  if (params.language !== 'all') {
    items = items.filter((snippet) => snippet.language === params.language)
  }

  if (params.tags.length > 0) {
    items = items.filter((snippet) => params.tags.every((tag) => snippet.tags.includes(tag)))
  }

  if (query) {
    items = items.filter((snippet) => matchesQuery(snippet, query))
  }

  items = [...items].sort((a, b) => {
    if (params.sort === 'newest') return b.updatedAt.localeCompare(a.updatedAt)
    if (params.sort === 'stars') return b.stars - a.stars
    return scoreSnippet(b, query) - scoreSnippet(a, query)
  })

  const total = items.length
  const page = items.slice(offset, offset + limit)
  const nextCursor = offset + limit < total ? String(offset + limit) : null

  return {
    items: page.map(cloneSnippet),
    nextCursor,
    total,
  }
}

export async function getSnippetBySlug(slug: string): Promise<Snippet> {
  await wait(120)
  const snippet = store.find(
    (candidate) =>
      candidate.slug === slug &&
      (candidate.visibility === 'public' || candidate.author.id === currentUser.id),
  )

  if (!snippet) {
    throw new ApiError('Snippet not found', 404)
  }

  return cloneSnippet(snippet)
}

export async function getSnippetById(id: string): Promise<Snippet> {
  await wait(120)
  const snippet = store.find((candidate) => candidate.id === id)

  if (!snippet) {
    throw new ApiError('Snippet not found', 404)
  }

  if (snippet.author.id !== currentUser.id && snippet.visibility === 'private') {
    throw new ApiError('You do not have access to this snippet', 403)
  }

  return cloneSnippet(snippet)
}

export async function getTags(): Promise<Tag[]> {
  await wait(80)
  return mockTags.map((tag) => ({ ...tag }))
}

export async function getViewerStats(): Promise<ViewerStats> {
  await wait(60)
  const publicSnippets = store.filter((snippet) => snippet.visibility === 'public')

  return {
    mySnippets: store.filter((snippet) => snippet.author.id === currentUser.id).length,
    starred: store.filter((snippet) => snippet.starredByMe).length,
    publicSnippets: publicSnippets.length,
    languages: new Set(publicSnippets.map((snippet) => snippet.language)).size,
  }
}

export async function getAuthorStats(username: string): Promise<AuthorStats> {
  await wait(60)
  const authored = store.filter(
    (snippet) => snippet.author.username === username && snippet.visibility === 'public',
  )

  return {
    snippets: authored.length,
    stars: authored.reduce((total, snippet) => total + snippet.stars, 0),
  }
}

export async function getRelatedSnippets(snippet: Snippet, limit = 3): Promise<Snippet[]> {
  await wait(120)

  return store
    .filter(
      (candidate) =>
        candidate.id !== snippet.id &&
        candidate.visibility === 'public' &&
        (candidate.tags.some((tag) => snippet.tags.includes(tag)) ||
          candidate.language === snippet.language),
    )
    .sort((a, b) => {
      const overlap = (candidate: Snippet) =>
        candidate.tags.filter((tag) => snippet.tags.includes(tag)).length
      return overlap(b) - overlap(a) || b.stars - a.stars
    })
    .slice(0, limit)
    .map(cloneSnippet)
}

export async function createSnippet(input: SnippetInput): Promise<Snippet> {
  await wait(220)

  const now = new Date().toISOString()
  const title = input.title.trim() || 'Untitled snippet'
  const snippet: Snippet = {
    id: `sn_${crypto.randomUUID().slice(0, 8)}`,
    slug: uniqueSlug(title),
    title,
    description: input.description.trim(),
    code: input.code,
    language: input.language,
    visibility: input.visibility,
    tags: [...input.tags],
    author: { ...currentUser },
    createdAt: now,
    updatedAt: now,
    stars: 0,
    starredByMe: false,
  }

  store.unshift(snippet)
  return cloneSnippet(snippet)
}

export async function updateSnippet(id: string, input: SnippetInput): Promise<Snippet> {
  await wait(220)
  const snippet = store.find((candidate) => candidate.id === id)

  if (!snippet) {
    throw new ApiError('Snippet not found', 404)
  }

  if (snippet.author.id !== currentUser.id) {
    throw new ApiError('You can only edit your own snippets', 403)
  }

  snippet.title = input.title.trim() || 'Untitled snippet'
  snippet.description = input.description.trim()
  snippet.code = input.code
  snippet.language = input.language
  snippet.visibility = input.visibility
  snippet.tags = [...input.tags]
  snippet.updatedAt = new Date().toISOString()

  return cloneSnippet(snippet)
}

export async function deleteSnippet(id: string): Promise<void> {
  await wait(180)
  const index = store.findIndex((candidate) => candidate.id === id)

  if (index === -1) {
    throw new ApiError('Snippet not found', 404)
  }

  if (store[index].author.id !== currentUser.id) {
    throw new ApiError('You can only delete your own snippets', 403)
  }

  store.splice(index, 1)
}

export async function toggleStar(slug: string): Promise<Snippet> {
  await wait(100)
  const snippet = store.find((candidate) => candidate.slug === slug)

  if (!snippet) {
    throw new ApiError('Snippet not found', 404)
  }

  snippet.starredByMe = !snippet.starredByMe
  snippet.stars = Math.max(0, snippet.stars + (snippet.starredByMe ? 1 : -1))

  return cloneSnippet(snippet)
}

function uniqueSlug(title: string) {
  const base = slugify(title) || 'untitled-snippet'
  let candidate = base
  let suffix = 2

  while (store.some((snippet) => snippet.slug === candidate)) {
    candidate = `${base}-${suffix}`
    suffix += 1
  }

  return candidate
}

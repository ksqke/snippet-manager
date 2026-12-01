export type LanguageKey =
  | 'typescript'
  | 'javascript'
  | 'go'
  | 'python'
  | 'rust'
  | 'sql'
  | 'shell'
  | 'json'

export type Visibility = 'public' | 'private'

export type SortKey = 'best' | 'newest' | 'stars'

export type ScopeKey = 'all' | 'mine' | 'starred'

export interface User {
  id: string
  name: string
  username: string
  avatarFrom: string
  avatarTo: string
  bio?: string
}

export interface Snippet {
  id: string
  slug: string
  title: string
  description: string
  code: string
  language: LanguageKey
  visibility: Visibility
  tags: string[]
  author: User
  createdAt: string
  updatedAt: string
  stars: number
  starredByMe: boolean
}

export interface SnippetInput {
  title: string
  description: string
  code: string
  language: LanguageKey
  visibility: Visibility
  tags: string[]
}

export interface SnippetFilters {
  q: string
  language: LanguageKey | 'all'
  tags: string[]
  sort: SortKey
  scope: ScopeKey
  author?: string
}

export interface SnippetSearchParams extends SnippetFilters {
  cursor?: string | null
  limit?: number
}

export interface SnippetPage {
  items: Snippet[]
  nextCursor: string | null
  total: number
}

export interface Tag {
  name: string
  count: number
}

export interface ViewerStats {
  mySnippets: number
  starred: number
  publicSnippets: number
  languages: number
}

export interface AuthorStats {
  snippets: number
  stars: number
}

export interface StarResult {
  starred: boolean
  stars: number
}

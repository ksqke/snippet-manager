export interface ApiUser {
  id: string
  email: string
  username: string
  created_at: string
}

export interface ApiAuthor {
  id: string
  username: string
}

export interface ApiSnippet {
  id: string
  slug: string
  title: string
  description: string
  code: string
  language: string
  visibility: string
  tags: string[]
  author: ApiAuthor
  stars: number
  starred: boolean
  created_at: string
  updated_at: string
}

export interface ApiSnippetPage {
  items: ApiSnippet[]
  next_cursor: string | null
  total: number
}

export interface ApiAuthResponse {
  user: ApiUser
  access_token: string
  token_type: string
  expires_in: number
}

export interface ApiProblem {
  type: string
  title: string
  status: number
  detail?: string
  instance?: string
  errors?: Record<string, string>
}

export interface ApiTagList {
  tags: Array<{ name: string; count: number }>
}

export interface ApiViewerStats {
  public_snippets: number
  languages: number
  my_snippets: number
  starred: number
}

export interface ApiAuthorStats {
  snippets: number
  stars: number
}

export interface ApiStarResult {
  starred: boolean
  stars: number
}

export interface ApiShareLink {
  url: string
  token: string
  expires_at: string
}

export interface ApiShareResolved {
  snippet: ApiSnippet
  expires_at: string
}

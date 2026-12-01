import { Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import { NewSnippetButton } from '@/components/auth/new-snippet-button'
import { AppTopbar } from '@/components/layout/app-topbar'

export function PublicTopbar() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/')
  }

  const search = (
    <form role="search" onSubmit={onSubmit} className="relative w-full">
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
        strokeWidth={1.8}
      />
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search title, description or code…"
        aria-label="Search snippets"
        className="h-9 w-full rounded-lg border-[1.5px] border-line-input bg-white pl-9 pr-3 text-[12.5px] text-ink outline-none transition-colors placeholder:text-[#9AA1AD] focus:border-brand"
      />
    </form>
  )

  return (
    <AppTopbar
      variant="public"
      search={search}
      actions={<NewSnippetButton size="sm" />}
    />
  )
}

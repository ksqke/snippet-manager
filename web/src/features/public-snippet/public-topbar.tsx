import { Plus, Search } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { Brand } from '@/components/brand/brand'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'

export function PublicTopbar() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = query.trim()
    navigate(trimmed ? `/?q=${encodeURIComponent(trimmed)}` : '/')
  }

  return (
    <header className="h-16 border-b border-line bg-white">
      <div className="mx-auto flex h-full max-w-[1440px] items-center gap-6 px-6 lg:px-10">
        <Brand size="sm" markSize={26} />

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
          <Link
            to="/"
            className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-[#F7F7F8] hover:text-ink"
          >
            Explore
          </Link>
        </nav>

        <form
          role="search"
          onSubmit={onSubmit}
          className="relative ml-auto hidden w-[360px] shrink-0 md:block"
        >
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
            strokeWidth={1.8}
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search snippets, tags, authors…"
            aria-label="Search snippets"
            className="h-9 w-full rounded-lg border-[1.5px] border-line-input bg-white pl-9 pr-3 text-[12.5px] text-ink outline-none transition-colors placeholder:text-[#9AA1AD] focus:border-brand"
          />
        </form>

        <div className="ml-auto flex shrink-0 items-center gap-3 md:ml-0">
          <Button asChild variant="primary" size="sm">
            <Link to="/new">
              <Plus className="h-3.5 w-3.5" />
              New snippet
            </Link>
          </Button>
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

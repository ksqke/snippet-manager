import { Menu } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'

import { Brand } from '@/components/brand/brand'
import { NewSnippetButton } from '@/components/auth/new-snippet-button'
import { UserMenu } from '@/components/layout/user-menu'

const scopeTitles: Record<string, string> = {
  all: 'Discover',
  mine: 'My snippets',
  starred: 'Starred',
}

export function DiscoverTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const [searchParams] = useSearchParams()
  const scope = searchParams.get('scope') ?? 'all'
  const title = scopeTitles[scope] ?? 'Discover'

  return (
    <header className="border-b border-line bg-canvas">
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-4 px-6 lg:px-12">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open navigation"
            className="-ml-2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-white hover:text-ink lg:hidden"
          >
            <Menu className="h-[18px] w-[18px]" />
          </button>

          <Brand size="sm" className="lg:hidden" />

          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-2 text-[12.5px] lg:flex"
          >
            <span className="text-ink-faint">Library</span>
            <span aria-hidden className="text-ink-ghost">
              /
            </span>
            <span className="font-medium text-ink">{title}</span>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <NewSnippetButton className="h-9 px-3.5" />
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

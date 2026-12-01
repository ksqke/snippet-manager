import { ArrowLeft, Menu } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { Brand } from '@/components/brand/brand'
import { UserMenu } from '@/components/layout/user-menu'
import { cn } from '@/lib/utils'

type TopbarVariant = 'workspace' | 'focus' | 'public'

interface AppTopbarProps {
  variant: TopbarVariant
  title?: string
  backTo?: string
  onOpenMenu?: () => void
  search?: ReactNode
  status?: ReactNode
  actions?: ReactNode
}

export function AppTopbar({
  variant,
  title,
  backTo,
  onOpenMenu,
  search,
  status,
  actions,
}: AppTopbarProps) {
  const hasSearch = Boolean(search)
  const hasStatus = Boolean(status)

  return (
    <header className="h-16 shrink-0 border-b border-line bg-white">
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        {variant === 'workspace' ? (
          <>
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open navigation"
              className="-ml-2 inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-[#F4F4F5] hover:text-ink lg:hidden"
            >
              <Menu className="h-[18px] w-[18px]" />
            </button>

            <Brand size="sm" className="lg:hidden" markSize={24} />

            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-2 text-[12.5px] lg:flex"
            >
              <span className="text-ink-faint">Library</span>
              <span aria-hidden className="text-ink-ghost">
                /
              </span>
              <span className="truncate font-medium text-ink">{title}</span>
            </nav>
          </>
        ) : variant === 'focus' ? (
          <>
            <Brand size="sm" markSize={24} />

            <span aria-hidden className="hidden h-6 w-px bg-line sm:block" />

            {backTo ? (
              <Link
                to={backTo}
                aria-label="Back"
                className="hidden h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-[#F4F4F5] hover:text-ink sm:inline-flex"
              >
                <ArrowLeft className="h-4 w-4" />
              </Link>
            ) : null}

            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-2 text-[12.5px] sm:flex"
            >
              <span className="shrink-0 text-ink-faint">My snippets</span>
              <span aria-hidden className="text-ink-ghost">
                /
              </span>
              <span className="truncate font-medium text-ink">{title || 'Untitled snippet'}</span>
            </nav>
          </>
        ) : (
          <>
            <Brand size="sm" markSize={26} />

            <nav aria-label="Primary navigation" className="hidden items-center gap-1 sm:flex">
              <Link
                to="/"
                className="rounded-md px-2.5 py-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:bg-[#F7F7F8] hover:text-ink"
              >
                Explore
              </Link>
            </nav>
          </>
        )}

        {hasSearch ? (
          <div className="ml-auto hidden w-[360px] shrink-0 md:block">{search}</div>
        ) : null}

        {hasStatus ? (
          <div className="ml-auto hidden shrink-0 items-center gap-1.5 text-[11.5px] text-ink-faint md:flex">
            {status}
          </div>
        ) : null}

        <div
          className={cn(
            'flex shrink-0 items-center gap-2',
            hasSearch || hasStatus ? 'ml-auto md:ml-0' : 'ml-auto',
          )}
        >
          {actions}
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

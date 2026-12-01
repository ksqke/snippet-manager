import { Code2, Compass, Star } from 'lucide-react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'

import { useUiStore } from '@/app/ui-store'
import { Brand } from '@/components/brand/brand'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { UserMenu } from '@/components/layout/user-menu'
import { useAuthStore } from '@/features/auth/auth-store'
import { useTagsQuery, useViewerStatsQuery } from '@/features/snippets/queries'
import { cn } from '@/lib/utils'

interface SidebarProps {
  onNavigate?: () => void
}

const navItems = [
  { key: 'all', label: 'Discover', icon: Compass, href: '/' },
  { key: 'mine', label: 'My snippets', icon: Code2, href: '/?scope=mine' },
  { key: 'starred', label: 'Starred', icon: Star, href: '/?scope=starred' },
] as const

export function Sidebar({ onNavigate }: SidebarProps) {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const tagsQuery = useTagsQuery()
  const statsQuery = useViewerStatsQuery()
  const authStatus = useAuthStore((state) => state.status)
  const currentUser = useAuthStore((state) => state.user)
  const openAuth = useUiStore((state) => state.openAuth)

  const scope = searchParams.get('scope') ?? 'all'
  const activeTags = (searchParams.get('tags') ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)

  const navCounts: Record<string, number | undefined> = currentUser
    ? {
        mine: statsQuery.data?.mySnippets,
        starred: statsQuery.data?.starred,
      }
    : {}

  return (
    <div className="flex h-full flex-col bg-white px-3 py-5">
      <div className="px-2">
        <Brand size="md" />
      </div>

      <nav aria-label="Main navigation" className="mt-6 flex flex-col gap-1">
        {navItems.map((item) => {
          const active = location.pathname === '/' && scope === item.key
          const Icon = item.icon
          const count = navCounts[item.key]

          return (
            <Link
              key={item.key}
              to={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex h-9 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors',
                active
                  ? 'bg-[#F2F2F5] text-ink'
                  : 'text-ink-muted hover:bg-[#F7F7F8] hover:text-ink',
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 shrink-0',
                  active ? 'text-brand' : 'text-ink-subtle group-hover:text-ink-muted',
                )}
                strokeWidth={1.8}
              />
              <span className="flex-1 truncate">{item.label}</span>
              {typeof count === 'number' ? (
                <span className="text-[11px] tabular-nums text-ink-faint">{count}</span>
              ) : null}
            </Link>
          )
        })}
      </nav>

      <div className="mx-3 my-5 h-px bg-line" />

      <section aria-labelledby="sidebar-tags-label" className="min-h-0">
        <h2
          id="sidebar-tags-label"
          className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-ink-faint"
        >
          Tags
        </h2>

        <div className="mt-2 flex flex-col">
          {tagsQuery.isPending ? (
            <div className="flex flex-col gap-2 px-3 py-1">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-5 w-full" />
              ))}
            </div>
          ) : (
            tagsQuery.data?.slice(0, 6).map((tag) => {
              const active = activeTags.includes(tag.name)

              return (
                <Link
                  key={tag.name}
                  to={`/?tags=${encodeURIComponent(tag.name)}`}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-7 items-center gap-2 rounded-md px-3 text-[12.5px] transition-colors',
                    active ? 'font-semibold text-ink' : 'text-ink-muted hover:bg-[#F7F7F8]',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'h-1.5 w-1.5 shrink-0 rounded-full',
                      active ? 'bg-brand' : 'bg-transparent',
                    )}
                  />
                  <span className="flex-1 truncate">#{tag.name}</span>
                  <span className="text-[11px] tabular-nums text-ink-faint">{tag.count}</span>
                </Link>
              )
            })
          )}
        </div>
      </section>

      <div className="mt-auto border-t border-line pt-4">
        {authStatus === 'loading' ? (
          <div className="flex items-center gap-3 px-2">
            <Skeleton className="h-7 w-7 rounded-full" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-2.5 w-16" />
            </div>
          </div>
        ) : currentUser ? (
          <div className="flex items-center gap-3 px-2">
            <Avatar user={currentUser} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-semibold text-ink">{currentUser.name}</p>
              <p className="truncate text-[11px] text-ink-faint">@{currentUser.username}</p>
            </div>
            <UserMenu />
          </div>
        ) : (
          <div className="px-2">
            <p className="text-[11.5px] leading-relaxed text-ink-subtle">
              Sign in to save snippets, star your favourites and manage share links.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3 w-full"
              onClick={() => openAuth('login')}
            >
              Sign in
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

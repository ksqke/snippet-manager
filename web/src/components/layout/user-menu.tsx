import { LogIn, LogOut, Star, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'

import { useUiStore } from '@/app/ui-store'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { useAuthStore } from '@/features/auth/auth-store'

export function UserMenu() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const status = useAuthStore((state) => state.status)
  const account = useAuthStore((state) => state.account)
  const user = useAuthStore((state) => state.user)
  const logout = useAuthStore((state) => state.logout)
  const openAuth = useUiStore((state) => state.openAuth)

  if (status === 'loading') {
    return <Skeleton className="h-8 w-8 rounded-full" />
  }

  if (status === 'anonymous' || !user) {
    return (
      <Button variant="secondary" size="sm" onClick={() => openAuth('login')}>
        <LogIn className="h-3.5 w-3.5" />
        Sign in
      </Button>
    )
  }

  async function handleLogout() {
    await logout()
    toast({ title: 'Signed out' })
    navigate('/')
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-brand/30 focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Avatar user={user} size="md" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          {user.name}
          <span className="mt-0.5 block truncate font-normal normal-case tracking-normal text-ink-faint">
            @{user.username}
            {account ? ` · ${account.email}` : ''}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/?scope=mine">
            <UserRound className="h-3.5 w-3.5" />
            My snippets
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/?scope=starred">
            <Star className="h-3.5 w-3.5" />
            Starred
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void handleLogout()}>
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

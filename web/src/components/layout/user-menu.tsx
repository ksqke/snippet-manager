import { LogOut, Star, UserRound } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/ui/toast'
import { currentUser } from '@/data/mock-data'

export function UserMenu() {
  const { toast } = useToast()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Open account menu"
          className="rounded-full ring-offset-2 transition-shadow hover:ring-2 hover:ring-brand/30 focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          <Avatar user={currentUser} size="md" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          {currentUser.name}
          <span className="mt-0.5 block font-normal normal-case tracking-normal text-ink-faint">
            @{currentUser.username}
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
        <DropdownMenuItem
          onSelect={() =>
            toast({
              title: 'Sign out is not wired yet',
              description: 'Auth lands together with the Go API.',
            })
          }
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

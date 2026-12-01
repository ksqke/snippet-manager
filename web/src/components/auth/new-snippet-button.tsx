import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'

import { useUiStore } from '@/app/ui-store'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/features/auth/auth-store'

interface NewSnippetButtonProps {
  size?: 'sm' | 'default'
  className?: string
}

export function NewSnippetButton({ size = 'default', className }: NewSnippetButtonProps) {
  const status = useAuthStore((state) => state.status)
  const openAuth = useUiStore((state) => state.openAuth)

  if (status === 'loading') {
    return (
      <Button variant="primary" size={size} className={className} disabled>
        New snippet
      </Button>
    )
  }

  if (status === 'anonymous') {
    return (
      <Button
        variant="primary"
        size={size}
        className={className}
        onClick={() => openAuth('login', '/new')}
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
        New snippet
      </Button>
    )
  }

  return (
    <Button asChild variant="primary" size={size} className={className}>
      <Link to="/new">
        <Plus className="h-3.5 w-3.5" strokeWidth={2} />
        New snippet
      </Link>
    </Button>
  )
}

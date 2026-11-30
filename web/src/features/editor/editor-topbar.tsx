import { ArrowLeft, Eye, Share2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Brand } from '@/components/brand/brand'
import { UserMenu } from '@/components/layout/user-menu'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface EditorTopbarProps {
  title: string
  status: string
  statusTone: 'saved' | 'dirty' | 'saving' | 'new'
  saving: boolean
  onSave: () => void
  onPreview: () => void
  onShare: () => void
}

const statusDot = {
  saved: 'bg-emerald-500',
  dirty: 'bg-amber-500',
  saving: 'bg-amber-500 animate-pulse',
  new: 'bg-ink-ghost',
}

export function EditorTopbar({
  title,
  status,
  statusTone,
  saving,
  onSave,
  onPreview,
  onShare,
}: EditorTopbarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-line bg-white">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <Brand size="sm" markSize={24} />
          <span aria-hidden className="hidden h-6 w-px bg-line sm:block" />
          <Link
            to="/?scope=mine"
            aria-label="Back to my snippets"
            className="hidden h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-[#F4F4F5] hover:text-ink sm:inline-flex"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <nav
            aria-label="Breadcrumb"
            className="hidden min-w-0 items-center gap-2 text-[12.5px] sm:flex"
          >
            <Link
              to="/?scope=mine"
              className="shrink-0 text-ink-faint transition-colors hover:text-ink-muted"
            >
              My snippets
            </Link>
            <span aria-hidden className="text-ink-ghost">
              /
            </span>
            <span className="truncate font-medium text-ink">{title || 'Untitled snippet'}</span>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span className="mr-1 hidden items-center gap-1.5 text-[11.5px] text-ink-faint md:flex">
            <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', statusDot[statusTone])} />
            {status}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={onPreview}
            className="hidden md:inline-flex"
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onShare}
            className="hidden sm:inline-flex"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </Button>
          <Button variant="primary" size="sm" onClick={onSave} disabled={saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
          <UserMenu />
        </div>
      </div>
    </header>
  )
}

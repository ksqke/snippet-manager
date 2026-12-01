import { Eye, Share2 } from 'lucide-react'

import { AppTopbar } from '@/components/layout/app-topbar'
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
    <AppTopbar
      variant="focus"
      title={title || 'Untitled snippet'}
      backTo="/?scope=mine"
      status={
        <>
          <span aria-hidden className={cn('h-1.5 w-1.5 rounded-full', statusDot[statusTone])} />
          {status}
        </>
      }
      actions={
        <>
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
        </>
      }
    />
  )
}

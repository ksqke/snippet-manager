import { X } from 'lucide-react'

import { getLanguageMeta } from '@/lib/languages'
import { cn } from '@/lib/utils'
import type { LanguageKey } from '@/types'

export function EditorTabBar({
  filename,
  language,
  onClose,
}: {
  filename: string
  language: LanguageKey
  onClose: () => void
}) {
  const meta = getLanguageMeta(language)

  return (
    <div className="flex h-12 shrink-0 items-stretch border-b border-code-line bg-code-panel">
      <div className="flex items-center gap-2 border-t-2 border-brand bg-code-bg px-3">
        <span
          aria-hidden
          className="inline-flex h-[17px] min-w-[15px] items-center justify-center rounded-[3px] px-1 text-[7px] font-bold tracking-tight"
          style={{ background: '#12395C', color: '#4AB4F0' }}
        >
          {meta.extension.toUpperCase()}
        </span>
        <span className="max-w-[220px] truncate text-[12px] font-medium text-[#E4E4E7]">
          {filename}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close editor"
          className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded text-code-muted transition-colors hover:bg-white/10 hover:text-code-ink"
        >
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  )
}

export function EditorBreadcrumb({
  filename,
  language,
}: {
  filename: string
  language: LanguageKey
}) {
  return (
    <div className="flex h-7 shrink-0 items-center justify-between gap-4 border-b border-code-line bg-code-sub px-4 text-[11px] text-code-muted">
      <span className="min-w-0 truncate">
        snippets <span className="px-1 text-code-ghost">/</span> {filename}
      </span>
      <span className="shrink-0">{getLanguageMeta(language).label}</span>
    </div>
  )
}

export function EditorStatusBar({
  language,
  line,
  column,
}: {
  language: LanguageKey
  line: number
  column: number
}) {
  return (
    <div
      className={cn(
        'flex h-7 shrink-0 items-center justify-between gap-4 border-t border-code-line bg-code-panel px-4',
        'text-[10.5px] text-code-muted',
      )}
    >
      <span>{getLanguageMeta(language).label}</span>
      <div className="flex items-center gap-4">
        <span>
          Ln {line}, Col {column}
        </span>
        <span className="hidden sm:inline">Spaces: 2</span>
        <span className="hidden sm:inline">UTF-8</span>
      </div>
    </div>
  )
}

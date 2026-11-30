import { getLanguageMeta } from '@/lib/languages'
import { cn } from '@/lib/utils'
import type { LanguageKey } from '@/types'

export function LanguageBadge({
  language,
  className,
}: {
  language: LanguageKey
  className?: string
}) {
  const meta = getLanguageMeta(language)

  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center rounded-full px-2.5 text-[12px] font-bold tracking-[0.03em]',
        className,
      )}
      style={{ background: meta.badge.background, color: meta.badge.color }}
    >
      {meta.label}
    </span>
  )
}

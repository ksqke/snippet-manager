import { useMemo } from 'react'

import { highlightCode } from '@/lib/prism'
import { cn } from '@/lib/utils'
import type { LanguageKey } from '@/types'

interface CodePreviewProps {
  code: string
  language: LanguageKey
  lines?: number
  className?: string
}

export function CodePreview({ code, language, lines = 4, className }: CodePreviewProps) {
  const preview = code.split('\n').slice(0, lines).join('\n')
  const html = useMemo(() => highlightCode(preview, language), [preview, language])

  return (
    <pre
      aria-hidden
      className={cn(
        'code-highlight h-[74px] overflow-hidden rounded-[10px] bg-code-bg p-3 font-mono text-[10.5px] leading-[16px] text-code-ink',
        className,
      )}
    >
      <code dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  )
}

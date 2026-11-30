import { FileCode2 } from 'lucide-react'
import { useMemo } from 'react'

import { useToast } from '@/components/ui/toast'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import {
  codeSize,
  countLines,
  downloadTextFile,
  formatBytes,
  snippetFilename,
} from '@/lib/format'
import { getLanguageMeta } from '@/lib/languages'
import { highlightCode } from '@/lib/prism'
import type { Snippet } from '@/types'

export function CodeViewer({ snippet }: { snippet: Snippet }) {
  const { toast } = useToast()
  const { copied, copy } = useCopyToClipboard()
  const meta = getLanguageMeta(snippet.language)
  const filename = snippetFilename(snippet.title, meta.extension)
  const lines = countLines(snippet.code)
  const html = useMemo(
    () => highlightCode(snippet.code, snippet.language),
    [snippet.code, snippet.language],
  )

  async function copyCode() {
    await copy(snippet.code)
    toast({ title: 'Code copied', variant: 'success' })
  }

  function download() {
    downloadTextFile(filename, snippet.code)
    toast({ title: 'Download started', variant: 'success' })
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[#1F1F25] bg-code-bg shadow-editor">
      <div className="flex h-11 items-center justify-between gap-4 border-b border-code-line bg-code-panel px-4">
        <div className="flex min-w-0 items-center gap-2">
          <FileCode2 className="h-4 w-4 shrink-0 text-code-muted" aria-hidden />
          <span className="truncate text-[12px] font-medium text-[#E4E4E7]">{filename}</span>
        </div>
        <div className="flex shrink-0 items-center gap-4 text-[11.5px] font-medium text-code-muted">
          <button
            type="button"
            onClick={() => void copyCode()}
            className="transition-colors hover:text-code-ink"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={download}
            className="transition-colors hover:text-code-ink"
          >
            Download
          </button>
        </div>
      </div>

      <div className="dark-scroll flex h-[400px] overflow-auto bg-code-bg py-3">
        <div
          aria-hidden
          className="sticky left-0 z-10 w-[52px] shrink-0 select-none bg-code-bg pr-4 text-right font-mono text-[10.5px] leading-[19px] text-code-ghost"
        >
          {Array.from({ length: lines }).map((_, index) => (
            <div key={index} className="h-[19px]">
              {index + 1}
            </div>
          ))}
        </div>
        <pre className="code-highlight m-0 min-w-0 flex-1 pr-5 font-mono text-[11.5px] leading-[19px] text-code-ink">
          <code dangerouslySetInnerHTML={{ __html: html }} />
        </pre>
      </div>

      <div className="flex h-8 items-center justify-between gap-4 border-t border-code-line bg-code-panel px-4 text-[10.5px] text-code-muted">
        <span>{meta.label}</span>
        <div className="flex items-center gap-4">
          <span>UTF-8</span>
          <span>
            {lines} lines · {formatBytes(codeSize(snippet.code))}
          </span>
        </div>
      </div>
    </div>
  )
}

import Editor, { type OnMount } from '@monaco-editor/react'
import { useRef } from 'react'

import '@/features/editor/monaco'
import { getLanguageMeta } from '@/lib/languages'
import { cn } from '@/lib/utils'
import type { LanguageKey } from '@/types'

interface CodeEditorProps {
  value: string
  language: LanguageKey
  onChange: (value: string) => void
  onCursorChange?: (position: { line: number; column: number }) => void
  className?: string
}

const monacoFontFamily =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace"

export function CodeEditor({
  value,
  language,
  onChange,
  onCursorChange,
  className,
}: CodeEditorProps) {
  const cursorHandlerRef = useRef(onCursorChange)
  cursorHandlerRef.current = onCursorChange

  const handleMount: OnMount = (editor) => {
    editor.focus()
    const position = editor.getPosition()
    if (position) {
      cursorHandlerRef.current?.({ line: position.lineNumber, column: position.column })
    }

    editor.onDidChangeCursorPosition((event) => {
      cursorHandlerRef.current?.({
        line: event.position.lineNumber,
        column: event.position.column,
      })
    })
  }

  return (
    <div className={cn('snip-monaco h-full w-full bg-code-bg', className)}>
      <Editor
        height="100%"
        width="100%"
        language={getLanguageMeta(language).monacoId}
        theme="snip-dark"
        value={value}
        onChange={(next) => onChange(next ?? '')}
        onMount={handleMount}
        loading={
          <div className="flex h-full items-center justify-center text-[11.5px] text-code-muted">
            Loading editor…
          </div>
        }
        options={{
          minimap: { enabled: false },
          fontFamily: monacoFontFamily,
          fontSize: 12,
          lineHeight: 20,
          padding: { top: 14, bottom: 14 },
          lineNumbersMinChars: 3,
          glyphMargin: false,
          folding: false,
          lineDecorationsWidth: 10,
          renderLineHighlight: 'line',
          renderLineHighlightOnlyWhenFocus: true,
          scrollBeyondLastLine: false,
          smoothScrolling: false,
          automaticLayout: true,
          tabSize: 2,
          insertSpaces: true,
          wordWrap: 'off',
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          scrollbar: {
            verticalScrollbarSize: 8,
            horizontalScrollbarSize: 8,
            useShadows: false,
          },
          guides: { indentation: false },
          contextmenu: false,
          quickSuggestions: false,
          suggestOnTriggerCharacters: false,
          acceptSuggestionOnEnter: 'off',
          fixedOverflowWidgets: true,
        }}
      />
    </div>
  )
}

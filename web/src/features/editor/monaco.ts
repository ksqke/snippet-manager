import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor'
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import cssWorker from 'monaco-editor/esm/vs/language/css/css.worker?worker'
import htmlWorker from 'monaco-editor/esm/vs/language/html/html.worker?worker'
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker'
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker'

self.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    if (label === 'json') return new jsonWorker()
    if (label === 'css' || label === 'scss' || label === 'less') return new cssWorker()
    if (label === 'html' || label === 'handlebars' || label === 'razor') return new htmlWorker()
    if (label === 'typescript' || label === 'javascript') return new tsWorker()
    return new editorWorker()
  },
}

loader.config({ monaco })

monaco.editor.defineTheme('snip-dark', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '6A9955' },
    { token: 'keyword', foreground: 'C586C0' },
    { token: 'string', foreground: 'CE9178' },
    { token: 'number', foreground: 'B5CEA8' },
    { token: 'regexp', foreground: 'D16969' },
    { token: 'type', foreground: '4EC9B0' },
    { token: 'type.identifier', foreground: '4EC9B0' },
    { token: 'identifier', foreground: 'D4D4D8' },
    { token: 'function', foreground: 'DCDCAA' },
    { token: 'delimiter', foreground: 'D4D4D8' },
    { token: 'tag', foreground: '569CD6' },
    { token: 'attribute.name', foreground: '9CDCFE' },
    { token: 'attribute.value', foreground: 'CE9178' },
  ],
  colors: {
    'editor.background': '#0B0B10',
    'editor.foreground': '#D4D4D8',
    'editorLineNumber.foreground': '#55555F',
    'editorLineNumber.activeForeground': '#8A8A93',
    'editorCursor.foreground': '#D4D4D8',
    'editor.selectionBackground': '#6366F140',
    'editor.inactiveSelectionBackground': '#6366F120',
    'editor.lineHighlightBackground': '#FFFFFF08',
    'editor.selectionHighlightBackground': '#FFFFFF10',
    'editorIndentGuide.background1': '#FFFFFF12',
    'editorIndentGuide.activeBackground1': '#FFFFFF24',
    'editorWhitespace.foreground': '#FFFFFF18',
    'editorOverviewRuler.border': '#00000000',
    'scrollbarSlider.background': '#FFFFFF18',
    'scrollbarSlider.hoverBackground': '#FFFFFF28',
    'scrollbarSlider.activeBackground': '#FFFFFF38',
  },
})

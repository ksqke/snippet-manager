import Prism from 'prismjs'
import 'prismjs/components/prism-typescript'
import 'prismjs/components/prism-jsx'
import 'prismjs/components/prism-tsx'
import 'prismjs/components/prism-go'
import 'prismjs/components/prism-python'
import 'prismjs/components/prism-rust'
import 'prismjs/components/prism-sql'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-json'

import { getLanguageMeta } from '@/lib/languages'
import type { LanguageKey } from '@/types'

export function highlightCode(code: string, language: LanguageKey) {
  const grammarName = getLanguageMeta(language).prismGrammar
  const grammar = Prism.languages[grammarName] ?? Prism.languages.clike
  return Prism.highlight(code, grammar, grammarName)
}

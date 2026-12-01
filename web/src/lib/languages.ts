import type { LanguageKey } from '@/types'

export interface LanguageMeta {
  key: LanguageKey
  label: string
  extension: string
  monacoId: string
  prismGrammar: string
  badge: { background: string; color: string }
}

const neutralBadge = {
  background: 'rgba(113, 113, 122, 0.14)',
  color: 'rgb(99, 99, 107)',
}

export const LANGUAGES: Record<LanguageKey, LanguageMeta> = {
  typescript: {
    key: 'typescript',
    label: 'TypeScript',
    extension: 'ts',
    monacoId: 'typescript',
    prismGrammar: 'typescript',
    badge: { background: 'rgba(49, 120, 198, 0.14)', color: 'rgb(43, 106, 174)' },
  },
  javascript: {
    key: 'javascript',
    label: 'JavaScript',
    extension: 'js',
    monacoId: 'javascript',
    prismGrammar: 'javascript',
    badge: { background: 'rgba(202, 138, 4, 0.14)', color: 'rgb(178, 121, 4)' },
  },
  go: {
    key: 'go',
    label: 'Go',
    extension: 'go',
    monacoId: 'go',
    prismGrammar: 'go',
    badge: { background: 'rgba(8, 145, 178, 0.14)', color: 'rgb(7, 128, 157)' },
  },
  python: {
    key: 'python',
    label: 'Python',
    extension: 'py',
    monacoId: 'python',
    prismGrammar: 'python',
    badge: { background: 'rgba(37, 99, 235, 0.14)', color: 'rgb(33, 87, 207)' },
  },
  rust: {
    key: 'rust',
    label: 'Rust',
    extension: 'rs',
    monacoId: 'rust',
    prismGrammar: 'rust',
    badge: { background: 'rgba(180, 83, 9, 0.14)', color: 'rgb(158, 73, 8)' },
  },
  sql: {
    key: 'sql',
    label: 'SQL',
    extension: 'sql',
    monacoId: 'sql',
    prismGrammar: 'sql',
    badge: { background: 'rgba(14, 116, 144, 0.14)', color: 'rgb(12, 102, 127)' },
  },
  shell: {
    key: 'shell',
    label: 'Shell',
    extension: 'sh',
    monacoId: 'shell',
    prismGrammar: 'bash',
    badge: { background: 'rgba(22, 163, 74, 0.14)', color: 'rgb(19, 143, 65)' },
  },
  json: {
    key: 'json',
    label: 'JSON',
    extension: 'json',
    monacoId: 'json',
    prismGrammar: 'json',
    badge: neutralBadge,
  },
}

export const LANGUAGE_KEYS = Object.keys(LANGUAGES) as LanguageKey[]

export function getLanguageMeta(language: LanguageKey): LanguageMeta {
  return LANGUAGES[language] ?? LANGUAGES.json
}

export function languageFilterOptions(): Array<
  { key: 'all'; label: 'All' } | { key: LanguageKey; label: string }
> {
  return [{ key: 'all', label: 'All' }, ...LANGUAGE_KEYS.map((key) => ({ key, label: LANGUAGES[key].label }))]
}

export function normalizeLanguage(value: string): LanguageKey {
  const normalized = value.trim().toLowerCase()
  const aliases: Record<string, LanguageKey> = {
    ts: 'typescript',
    js: 'javascript',
    py: 'python',
    golang: 'go',
    rs: 'rust',
    bash: 'shell',
    sh: 'shell',
    yml: 'json',
  }
  if (LANGUAGE_KEYS.includes(normalized as LanguageKey)) {
    return normalized as LanguageKey
  }
  return aliases[normalized] ?? 'json'
}

import { useCallback, useEffect, useMemo, useState } from 'react'

import {
  useDeleteSnippetMutation,
  useSaveSnippetMutation,
  useSnippetByIdQuery,
} from '@/features/snippets/queries'
import type { LanguageKey, Snippet, Visibility } from '@/types'

export interface SnippetDraft {
  title: string
  description: string
  code: string
  language: LanguageKey
  visibility: Visibility
  tags: string[]
}

const starterCode = `// Write your snippet here
`

const emptyDraft: SnippetDraft = {
  title: '',
  description: '',
  code: starterCode,
  language: 'typescript',
  visibility: 'public',
  tags: [],
}

function draftFromSnippet(snippet: Snippet): SnippetDraft {
  return {
    title: snippet.title,
    description: snippet.description,
    code: snippet.code,
    language: snippet.language,
    visibility: snippet.visibility,
    tags: [...snippet.tags],
  }
}

export function useSnippetDraft(id?: string) {
  const snippetQuery = useSnippetByIdQuery(id)
  const saveMutation = useSaveSnippetMutation()
  const deleteMutation = useDeleteSnippetMutation()

  const [draft, setDraft] = useState<SnippetDraft>(emptyDraft)
  const [baseline, setBaseline] = useState(() => JSON.stringify(emptyDraft))
  const [savedSnippet, setSavedSnippet] = useState<Snippet | null>(null)
  const [hydratedId, setHydratedId] = useState<string | null>(id ? null : 'new')

  useEffect(() => {
    if (!id) {
      if (hydratedId !== 'new') {
        setDraft(emptyDraft)
        setBaseline(JSON.stringify(emptyDraft))
        setSavedSnippet(null)
        setHydratedId('new')
      }
      return
    }

    if (snippetQuery.data && hydratedId !== snippetQuery.data.id) {
      const nextDraft = draftFromSnippet(snippetQuery.data)
      setDraft(nextDraft)
      setBaseline(JSON.stringify(nextDraft))
      setSavedSnippet(snippetQuery.data)
      setHydratedId(snippetQuery.data.id)
    }
  }, [id, hydratedId, snippetQuery.data])

  const updateDraft = useCallback((patch: Partial<SnippetDraft>) => {
    setDraft((current) => ({ ...current, ...patch }))
  }, [])

  const addTag = useCallback((rawTag: string) => {
    const tag = rawTag.trim().replace(/^#+/, '').toLowerCase()
    if (!tag) return
    setDraft((current) =>
      current.tags.includes(tag) ? current : { ...current, tags: [...current.tags, tag] },
    )
  }, [])

  const removeTag = useCallback((tag: string) => {
    setDraft((current) => ({
      ...current,
      tags: current.tags.filter((currentTag) => currentTag !== tag),
    }))
  }, [])

  const save = useCallback(async () => {
    const saved = await saveMutation.mutateAsync({
      id: savedSnippet?.id,
      input: draft,
    })
    const nextDraft = draftFromSnippet(saved)
    setDraft(nextDraft)
    setBaseline(JSON.stringify(nextDraft))
    setSavedSnippet(saved)
    if (id) setHydratedId(saved.id)
    return saved
  }, [draft, id, saveMutation, savedSnippet?.id])

  const remove = useCallback(async () => {
    if (!savedSnippet) return
    await deleteMutation.mutateAsync({ id: savedSnippet.id, slug: savedSnippet.slug })
  }, [deleteMutation, savedSnippet])

  const dirty = useMemo(() => JSON.stringify(draft) !== baseline, [baseline, draft])

  return {
    snippetQuery,
    draft,
    savedSnippet,
    dirty,
    updateDraft,
    addTag,
    removeTag,
    save,
    remove,
    isSaving: saveMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}

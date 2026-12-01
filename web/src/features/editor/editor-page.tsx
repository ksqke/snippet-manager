import { AlertTriangle } from 'lucide-react'
import { useCallback, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'

import { AuthRequiredPage } from '@/components/auth/auth-required-page'
import { PageLoading } from '@/components/layout/page-loading'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { useToast } from '@/components/ui/toast'
import { CodeEditor } from '@/features/editor/code-editor'
import { DetailsPanel } from '@/features/editor/details-panel'
import {
  EditorBreadcrumb,
  EditorStatusBar,
  EditorTabBar,
} from '@/features/editor/editor-chrome'
import { EditorTopbar } from '@/features/editor/editor-topbar'
import { useSnippetDraft } from '@/features/editor/use-snippet-draft'
import { useAuthStore } from '@/features/auth/auth-store'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useHotkey } from '@/hooks/use-hotkey'
import { createShareLink } from '@/services/snippets'
import { formatDate, snippetFilename } from '@/lib/format'
import { getLanguageMeta } from '@/lib/languages'

export default function EditorPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const { toast } = useToast()
  const { copy } = useCopyToClipboard()
  const authStatus = useAuthStore((state) => state.status)
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const {
    snippetQuery,
    draft,
    savedSnippet,
    dirty,
    updateDraft: updateDraftState,
    addTag,
    removeTag,
    save,
    remove,
    isSaving,
    isDeleting,
  } = useSnippetDraft(id)

  const title = draft.title.trim() || 'Untitled snippet'
  const filename = snippetFilename(title, getLanguageMeta(draft.language).extension)
  const statusTone = isSaving ? 'saving' : dirty ? 'dirty' : savedSnippet ? 'saved' : 'new'
  const status = isSaving
    ? 'Saving…'
    : dirty
      ? 'Unsaved changes'
      : savedSnippet
        ? 'All changes saved'
        : 'New draft'

  const validateDraft = useCallback(() => {
    const errors: Record<string, string> = {}
    if (!draft.title.trim()) {
      errors.title = 'Title is required.'
    } else if (draft.title.trim().length > 160) {
      errors.title = 'Title must be at most 160 characters.'
    }
    if (!draft.code.trim()) {
      errors.code = 'Code is required.'
    }
    setFieldErrors(errors)
    return errors
  }, [draft.code, draft.title])

  const updateDraft = useCallback(
    (patch: Parameters<typeof updateDraftState>[0]) => {
      setFieldErrors({})
      updateDraftState(patch)
    },
    [updateDraftState],
  )

  const persist = useCallback(async () => {
    const validation = validateDraft()
    if (Object.keys(validation).length > 0) {
      toast({
        title: 'Please check the snippet',
        description: Object.values(validation)[0],
        variant: 'error',
      })
      return null
    }

    const saved = await save()
    if (!id) {
      navigate(`/snippets/${saved.id}/edit`, { replace: true })
    }
    return saved
  }, [id, navigate, save, toast, validateDraft])

  const handleSave = useCallback(async () => {
    try {
      const saved = await persist()
      if (!saved) return
      toast({ title: 'Snippet saved', variant: 'success' })
    } catch (error) {
      toast({
        title: 'Could not save the snippet',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
        variant: 'error',
      })
    }
  }, [persist, toast])

  const handlePreview = useCallback(async () => {
    try {
      const saved = await persist()
      if (!saved) return
      navigate(`/s/${saved.slug}`)
    } catch (error) {
      toast({
        title: 'Could not open the preview',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
        variant: 'error',
      })
    }
  }, [navigate, persist, toast])

  const handleShare = useCallback(async () => {
    try {
      const saved = savedSnippet && !dirty ? savedSnippet : await persist()
      if (!saved) return
      const link = await createShareLink(saved.id)
      await copy(link.url)
      toast({
        title: 'Share link copied',
        description: `Expires ${formatDate(link.expiresAt)}.`,
        variant: 'success',
      })
    } catch (error) {
      toast({
        title: 'Could not create a share link',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
        variant: 'error',
      })
    }
  }, [copy, dirty, persist, savedSnippet, toast])

  const handleDelete = useCallback(async () => {
    try {
      await remove()
      toast({ title: 'Snippet deleted', variant: 'success' })
      navigate('/?scope=mine')
    } catch (error) {
      toast({
        title: 'Could not delete the snippet',
        description: error instanceof Error ? error.message : 'Try again in a moment.',
        variant: 'error',
      })
    } finally {
      setConfirmOpen(false)
    }
  }, [navigate, remove, toast])

  useDocumentTitle(`${title} · Edit · snip.`)
  useHotkey(
    'mod+s',
    (event) => {
      event.preventDefault()
      void handleSave()
    },
    !isSaving,
  )

  if (authStatus === 'loading') {
    return <PageLoading label="Checking session…" />
  }

  if (authStatus === 'anonymous') {
    return (
      <AuthRequiredPage
        title="Sign in to edit snippets"
        description="The editor is available after sign-in. Public snippets can still be opened read-only."
        redirect={`${location.pathname}${location.search}`}
      />
    )
  }

  if (id && snippetQuery.isLoading) {
    return <PageLoading label="Loading snippet…" />
  }

  if (id && snippetQuery.isError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas px-6">
        <div className="w-full max-w-md rounded-xl border border-line bg-white p-6 text-center shadow-card">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#FEF3C7]">
            <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden />
          </span>
          <h1 className="mt-4 text-[16px] font-semibold text-ink">Snippet could not be loaded</h1>
          <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-subtle">
            {snippetQuery.error instanceof Error
              ? snippetQuery.error.message
              : 'The snippet may have been removed or you may not have access.'}
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to="/?scope=mine">Back to my snippets</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas lg:h-screen lg:overflow-hidden">
      <EditorTopbar
        title={title}
        status={status}
        statusTone={statusTone}
        saving={isSaving}
        onSave={() => void handleSave()}
        onPreview={() => void handlePreview()}
        onShare={() => void handleShare()}
      />

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <section className="min-w-0 flex-1 p-4 sm:p-6">
          <div className="flex h-[60vh] min-h-[420px] flex-col overflow-hidden rounded-xl border border-[#1F1F25] bg-code-bg shadow-editor lg:h-[calc(100vh-112px)]">
            <EditorTabBar
              filename={filename}
              language={draft.language}
              onClose={() => navigate('/?scope=mine')}
            />
            <EditorBreadcrumb filename={filename} language={draft.language} />
            {fieldErrors.code ? (
              <div className="border-b border-red-900/40 bg-red-950/30 px-4 py-1.5 text-[11px] text-red-300">
                {fieldErrors.code}
              </div>
            ) : null}
            <div className="min-h-0 flex-1">
              <CodeEditor
                value={draft.code}
                language={draft.language}
                onChange={(code) => updateDraft({ code })}
                onCursorChange={setCursor}
              />
            </div>
            <EditorStatusBar
              language={draft.language}
              line={cursor.line}
              column={cursor.column}
            />
          </div>
        </section>

        <DetailsPanel
          draft={draft}
          savedSnippet={savedSnippet}
          dirty={dirty}
          isSaving={isSaving}
          isDeleting={isDeleting}
          onUpdate={updateDraft}
          onAddTag={addTag}
          onRemoveTag={removeTag}
          errors={fieldErrors}
          onSave={() => void handleSave()}
          onRequestDelete={() => setConfirmOpen(true)}
        />
      </main>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete this snippet?"
        description="This permanently removes the snippet, its share links and stars. This action cannot be undone."
        confirmLabel="Delete snippet"
        loading={isDeleting}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}

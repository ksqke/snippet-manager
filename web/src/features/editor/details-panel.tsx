import { Copy, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/components/ui/toast'
import { TagInput } from '@/features/editor/tag-input'
import type { SnippetDraft } from '@/features/editor/use-snippet-draft'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { codeSize, countLines, formatBytes, formatDate, formatRelativeTime } from '@/lib/format'
import { LANGUAGE_KEYS, getLanguageMeta } from '@/lib/languages'
import type { LanguageKey, Snippet, Visibility } from '@/types'

interface DetailsPanelProps {
  draft: SnippetDraft
  savedSnippet: Snippet | null
  dirty: boolean
  isSaving: boolean
  isDeleting: boolean
  errors?: Record<string, string>
  onUpdate: (patch: Partial<SnippetDraft>) => void
  onAddTag: (tag: string) => void
  onRemoveTag: (tag: string) => void
  onSave: () => void
  onRequestDelete: () => void
}

function FieldLabel({ htmlFor, children }: { htmlFor?: string; children: string }) {
  return (
    <label htmlFor={htmlFor} className="text-[11.5px] font-medium text-ink-subtle">
      {children}
    </label>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 text-[11.5px]">
      <span className="text-ink-faint">{label}</span>
      <span className="text-right font-medium text-ink-muted">{value}</span>
    </div>
  )
}

export function DetailsPanel({
  draft,
  savedSnippet,
  dirty,
  isSaving,
  isDeleting,
  errors,
  onUpdate,
  onAddTag,
  onRemoveTag,
  onSave,
  onRequestDelete,
}: DetailsPanelProps) {
  const { toast } = useToast()
  const { copy } = useCopyToClipboard()
  const showShareLink = Boolean(
    savedSnippet && savedSnippet.visibility === 'public' && draft.visibility === 'public',
  )
  const shareUrl = showShareLink && savedSnippet
    ? `${window.location.origin}/s/${savedSnippet.slug}`
    : ''
  const statusLabel = dirty
    ? 'Unsaved changes'
    : savedSnippet
      ? 'All changes saved'
      : 'Not saved yet'

  async function copyShareLink() {
    if (!shareUrl) return
    await copy(shareUrl)
    toast({ title: 'Share link copied', variant: 'success' })
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-line bg-white lg:h-[calc(100vh-56px)] lg:w-[360px] lg:border-l lg:border-t-0">
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">Snippet details</h2>
          <span className="text-[10.5px] text-ink-faint">⌘ S</span>
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-2">
            <FieldLabel htmlFor="snippet-title">Title</FieldLabel>
            <Input
              id="snippet-title"
              value={draft.title}
              onChange={(event) => onUpdate({ title: event.target.value })}
              placeholder="Untitled snippet"
              maxLength={120}
              aria-invalid={Boolean(errors?.title)}
              aria-describedby={errors?.title ? 'snippet-title-error' : undefined}
              className={errors?.title ? 'border-red-400 focus:border-red-500' : undefined}
            />
            {errors?.title ? (
              <p id="snippet-title-error" className="text-[11px] text-red-600">
                {errors.title}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="snippet-description">Description</FieldLabel>
            <Textarea
              id="snippet-description"
              value={draft.description}
              onChange={(event) => onUpdate({ description: event.target.value })}
              placeholder="What does this snippet solve?"
              className="h-[96px]"
              maxLength={400}
            />
          </div>

          <div className="space-y-2">
            <FieldLabel htmlFor="snippet-language">Language</FieldLabel>
            <Select
              id="snippet-language"
              value={draft.language}
              onChange={(event) => onUpdate({ language: event.target.value as LanguageKey })}
            >
              {LANGUAGE_KEYS.map((language) => (
                <option key={language} value={language}>
                  {getLanguageMeta(language).label}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <FieldLabel>Tags</FieldLabel>
            <TagInput tags={draft.tags} onAdd={onAddTag} onRemove={onRemoveTag} />
          </div>
        </div>

        <div className="my-5 h-px bg-line" />

        <div className="space-y-3">
          <FieldLabel htmlFor="snippet-visibility">Visibility</FieldLabel>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[13px] font-semibold text-ink">
              {draft.visibility === 'public' ? 'Public' : 'Private'}
            </span>
            <Switch
              id="snippet-visibility"
              checked={draft.visibility === 'public'}
              onCheckedChange={(checked) =>
                onUpdate({ visibility: (checked ? 'public' : 'private') as Visibility })
              }
              aria-label="Toggle snippet visibility"
            />
          </div>
          <p className="text-[11.5px] leading-relaxed text-ink-faint">
            {draft.visibility === 'public'
              ? 'Anyone can discover this snippet and view it by its link.'
              : 'Only you can access it. A share link can still be created.'}
          </p>
        </div>

        {showShareLink ? (
          <>
            <div className="my-5 h-px bg-line" />

            <div className="space-y-2">
              <FieldLabel htmlFor="share-link">Share link</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="share-link"
                  value={shareUrl}
                  readOnly
                  className="h-[38px] flex-1 text-[11.5px] text-ink-muted"
                  onFocus={(event) => event.currentTarget.select()}
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => void copyShareLink()}
                  aria-label="Copy share link"
                  className="h-[38px] shrink-0"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </Button>
              </div>
            </div>
          </>
        ) : null}

        <div className="my-5 h-px bg-line" />

        <div className="space-y-2.5">
          <h3 className="text-[11.5px] font-medium text-ink-subtle">Details</h3>
          <DetailRow
            label="Created"
            value={savedSnippet ? formatDate(savedSnippet.createdAt) : '—'}
          />
          <DetailRow
            label="Updated"
            value={savedSnippet ? formatRelativeTime(savedSnippet.updatedAt) : '—'}
          />
          <DetailRow
            label="Size"
            value={`${formatBytes(codeSize(draft.code))} · ${countLines(draft.code)} lines`}
          />
        </div>

        {savedSnippet ? (
          <>
            <div className="my-5 h-px bg-line" />
            <button
              type="button"
              onClick={onRequestDelete}
              disabled={isDeleting}
              className="inline-flex items-center gap-2 text-[12.5px] font-medium text-danger transition-opacity hover:opacity-80 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete snippet
            </button>
          </>
        ) : null}
      </div>

      <div className="shrink-0 border-t border-line px-6 py-4">
        <Button variant="primary" className="h-10 w-full" onClick={onSave} disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save changes'}
        </Button>
        <p className="mt-2 text-center text-[11px] text-ink-faint">{statusLabel}</p>
      </div>
    </aside>
  )
}

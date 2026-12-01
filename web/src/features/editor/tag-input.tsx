import { Plus } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'

import { Input } from '@/components/ui/input'
import { TagBadge } from '@/features/snippets/components/tag-badge'
import { useTagsQuery } from '@/features/snippets/queries'

const tagPattern = /^[a-z0-9+#._-]{1,32}$/

interface TagInputProps {
  tags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
}

export function TagInput({ tags, onAdd, onRemove }: TagInputProps) {
  const tagsQuery = useTagsQuery()
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)
  const [error, setError] = useState('')

  const normalized = value.trim().replace(/^#+/, '').toLowerCase()
  const exists = (tagsQuery.data ?? []).some((tag) => tag.name === normalized)
  const valid = tagPattern.test(normalized)
  const canCreate = normalized.length > 0 && valid && !exists && !tags.includes(normalized)
  const suggestions = (tagsQuery.data ?? [])
    .filter(
      (tag) =>
        !tags.includes(tag.name) &&
        (normalized.length === 0 || tag.name.includes(normalized)),
    )
    .slice(0, 6)

  function commit(tag: string) {
    onAdd(tag)
    setValue('')
    setError('')
    setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      if (!value.trim()) return
      if (!valid) {
        setError('Use letters, numbers and + # . _ - (max 32 characters).')
        return
      }
      commit(value)
    }
    if (event.key === 'Backspace' && !value && tags.length > 0) {
      onRemove(tags[tags.length - 1])
    }
    if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {tags.length === 0 ? (
          <span className="text-[11.5px] text-ink-faint">No tags yet</span>
        ) : (
          tags.map((tag) => (
            <TagBadge key={tag} tag={tag} onRemove={() => onRemove(tag)} />
          ))
        )}
      </div>

      <div className="relative mt-2">
        <Input
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setError('')
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          placeholder="Add a tag…"
          aria-label="Add a tag"
          autoComplete="off"
          aria-invalid={Boolean(error || (normalized.length > 0 && !valid))}
          className="h-[38px] text-[12.5px]"
        />

        {error || (normalized.length > 0 && !valid) ? (
          <p className="mt-1 text-[10.5px] text-red-600">
            {error || 'Use letters, numbers and + # . _ - (max 32 characters).'}
          </p>
        ) : null}

        {open && (suggestions.length > 0 || canCreate) ? (
          <div
            role="listbox"
            aria-label="Tag suggestions"
            className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-lg border border-line bg-white p-1 shadow-popover"
          >
            {canCreate ? (
              <button
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commit(normalized)}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-brand transition-colors hover:bg-brand-soft"
              >
                <span className="flex items-center gap-1.5">
                  <Plus className="h-3 w-3" />
                  Create #{normalized}
                </span>
                <span className="text-[10px] font-medium text-ink-faint">new</span>
              </button>
            ) : null}

            {suggestions.map((tag) => (
              <button
                key={tag.name}
                type="button"
                role="option"
                aria-selected={false}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => commit(tag.name)}
                className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[12.5px] text-ink-muted transition-colors hover:bg-[#F4F4F5] hover:text-ink"
              >
                <span>#{tag.name}</span>
                <span className="text-[10.5px] text-ink-faint">{tag.count}</span>
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  )
}

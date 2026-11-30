import { useState, type KeyboardEvent } from 'react'

import { Input } from '@/components/ui/input'
import { TagBadge } from '@/features/snippets/components/tag-badge'
import { useTagsQuery } from '@/features/snippets/queries'

interface TagInputProps {
  tags: string[]
  onAdd: (tag: string) => void
  onRemove: (tag: string) => void
}

export function TagInput({ tags, onAdd, onRemove }: TagInputProps) {
  const tagsQuery = useTagsQuery()
  const [value, setValue] = useState('')
  const [open, setOpen] = useState(false)

  const normalized = value.trim().replace(/^#+/, '').toLowerCase()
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
    setOpen(false)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault()
      if (value.trim()) commit(value)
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
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          placeholder="Add a tag…"
          aria-label="Add a tag"
          autoComplete="off"
          className="h-[38px] text-[12.5px]"
        />

        {open && suggestions.length > 0 ? (
          <div
            role="listbox"
            aria-label="Tag suggestions"
            className="absolute left-0 right-0 top-[calc(100%+4px)] z-30 overflow-hidden rounded-lg border border-line bg-white p-1 shadow-popover"
          >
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

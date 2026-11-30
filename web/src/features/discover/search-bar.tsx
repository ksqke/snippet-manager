import { Search } from 'lucide-react'
import { forwardRef, type KeyboardEvent } from 'react'

import { Kbd } from '@/components/ui/kbd'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export const SearchBar = forwardRef<HTMLInputElement, SearchBarProps>(function SearchBar(
  {
    value,
    onChange,
    placeholder = 'Search title, description or code…',
    className,
  },
  ref,
) {
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape' && value) {
      onChange('')
    }
  }

  return (
    <div role="search" className={cn('relative', className)}>
      <Search
        aria-hidden
        className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-ink-subtle"
        strokeWidth={1.8}
      />
      <input
        ref={ref}
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label="Search snippets"
        className="h-12 w-full rounded-lg border-[1.5px] border-line-input bg-white pl-11 pr-24 text-sm text-ink shadow-[0_1px_2px_rgba(24,24,27,0.03)] outline-none transition-colors placeholder:text-[#9AA1AD] focus:border-brand"
      />
      <Kbd className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2">
        ⌘ K
      </Kbd>
    </div>
  )
})

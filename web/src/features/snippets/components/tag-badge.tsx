import { X } from 'lucide-react'

import { cn } from '@/lib/utils'

interface TagBadgeProps {
  tag: string
  selected?: boolean
  onRemove?: () => void
  className?: string
}

export function TagBadge({ tag, selected = false, onRemove, className }: TagBadgeProps) {
  const label = `#${tag}`

  if (onRemove) {
    return (
      <span
        className={cn(
          'inline-flex h-[24px] items-center gap-1 rounded-full pl-2.5 pr-1.5 text-[12px] font-bold tracking-[0.03em]',
          selected ? 'bg-brand text-white' : 'text-[#63636B]',
          className,
        )}
        style={selected ? undefined : { background: 'rgba(113, 113, 122, 0.14)' }}
      >
        {label}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove tag ${tag}`}
          className="inline-flex h-4 w-4 items-center justify-center rounded-full transition-colors hover:bg-black/10"
        >
          <X className="h-2.5 w-2.5" />
        </button>
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center rounded-full px-2.5 text-[12px] font-bold tracking-[0.03em]',
        selected ? 'bg-brand text-white' : 'text-[#63636B]',
        className,
      )}
      style={selected ? undefined : { background: 'rgba(113, 113, 122, 0.14)' }}
    >
      {label}
    </span>
  )
}

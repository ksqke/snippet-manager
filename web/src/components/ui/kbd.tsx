import type { HTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

export function Kbd({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center justify-center rounded-full px-2.5 text-[11px] font-semibold tracking-wide text-[#63636B]',
        className,
      )}
      style={{ background: 'rgba(113, 113, 122, 0.14)' }}
      {...props}
    />
  )
}

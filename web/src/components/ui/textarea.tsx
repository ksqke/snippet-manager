import { forwardRef, type TextareaHTMLAttributes } from 'react'

import { cn } from '@/lib/utils'

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'w-full resize-none rounded-lg border-[1.5px] border-line-input bg-white px-3 py-2.5 text-[13.5px] leading-relaxed text-ink outline-none transition-colors placeholder:text-[#9AA1AD] focus:border-brand disabled:cursor-not-allowed disabled:opacity-60',
      className,
    )}
    {...props}
  />
))

Textarea.displayName = 'Textarea'

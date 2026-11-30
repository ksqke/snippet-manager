import { Link } from 'react-router-dom'

import { cn } from '@/lib/utils'

export function LogoMark({
  size = 28,
  className,
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      aria-hidden
      className={cn('shrink-0', className)}
    >
      <rect width="28" height="28" rx="8" fill="#6366F1" />
      <path
        d="M10.2 9.3 6.4 14l3.8 4.7M17.8 9.3l3.8 4.7-3.8 4.7"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.7 7.6 12.3 20.4"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function Brand({
  size = 'md',
  className,
  markSize,
}: {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  markSize?: number
}) {
  const textSize = {
    sm: 'text-[16px]',
    md: 'text-[19px]',
    lg: 'text-[21px]',
  }[size]

  return (
    <Link
      to="/"
      aria-label="snip. home"
      className={cn('inline-flex items-center gap-2.5', className)}
    >
      <LogoMark size={markSize ?? (size === 'sm' ? 24 : 28)} />
      <span className={cn('font-bold tracking-[-0.02em] text-ink', textSize)}>snip.</span>
    </Link>
  )
}

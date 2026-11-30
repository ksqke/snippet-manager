import { cn } from '@/lib/utils'
import type { User } from '@/types'

const sizeClasses = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-8 w-8 text-[12px]',
  lg: 'h-10 w-10 text-[14px]',
  xl: 'h-12 w-12 text-[16px]',
}

interface AvatarProps {
  user: Pick<User, 'name' | 'avatarFrom' | 'avatarTo'>
  size?: keyof typeof sizeClasses
  className?: string
}

export function Avatar({ user, size = 'md', className }: AvatarProps) {
  const initial = user.name.trim().charAt(0).toUpperCase() || '?'

  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold text-white',
        sizeClasses[size],
        className,
      )}
      style={{
        background: `linear-gradient(135deg, ${user.avatarFrom}, ${user.avatarTo})`,
      }}
    >
      {initial}
    </span>
  )
}

import { LockKeyhole } from 'lucide-react'

import { useUiStore } from '@/app/ui-store'
import { Button } from '@/components/ui/button'

interface AuthGateProps {
  title: string
  description: string
  redirect?: string
}

export function AuthGate({ title, description, redirect }: AuthGateProps) {
  const openAuth = useUiStore((state) => state.openAuth)

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line-input bg-white px-6 py-20 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft">
        <LockKeyhole className="h-5 w-5 text-brand" aria-hidden />
      </span>
      <h2 className="mt-4 text-[15px] font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-ink-subtle">{description}</p>
      <Button variant="primary" className="mt-5" onClick={() => openAuth('login', redirect)}>
        Sign in to continue
      </Button>
    </div>
  )
}

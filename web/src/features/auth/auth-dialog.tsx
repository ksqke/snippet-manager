import { X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import { LogoMark } from '@/components/brand/brand'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useToast } from '@/components/ui/toast'
import { useUiStore } from '@/app/ui-store'
import { useAuthStore } from '@/features/auth/auth-store'
import { ApiError } from '@/lib/api-client'
import { cn } from '@/lib/utils'

export function AuthDialog() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const open = useUiStore((state) => state.authDialogOpen)
  const mode = useUiStore((state) => state.authMode)
  const redirect = useUiStore((state) => state.authRedirect)
  const closeAuth = useUiStore((state) => state.closeAuth)
  const setAuthMode = useUiStore((state) => state.setAuthMode)
  const login = useAuthStore((state) => state.login)
  const register = useAuthStore((state) => state.register)

  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [generalError, setGeneralError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setFieldErrors({})
    setGeneralError('')
    setPassword('')
  }, [open, mode])

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setFieldErrors({})
    setGeneralError('')

    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password })
        toast({ title: 'Welcome back', variant: 'success' })
      } else {
        await register({
          email: email.trim(),
          username: username.trim().toLowerCase(),
          password,
        })
        toast({ title: 'Account created', variant: 'success' })
      }

      closeAuth()
      if (redirect) navigate(redirect)
    } catch (error) {
      if (error instanceof ApiError) {
        setFieldErrors(error.fields)
        setGeneralError(
          Object.keys(error.fields).length === 0
            ? error.message
            : 'Please fix the highlighted fields.',
        )
      } else {
        setGeneralError(error instanceof Error ? error.message : 'Something went wrong.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const isRegister = mode === 'register'

  return (
    <Dialog open={open} onOpenChange={(next) => !next && closeAuth()}>
      <DialogContent>
        <DialogClose
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-subtle transition-colors hover:bg-[#F4F4F5] hover:text-ink"
          aria-label="Close dialog"
        >
          <X className="h-4 w-4" />
        </DialogClose>

        <div className="flex items-center gap-2.5">
          <LogoMark size={28} />
          <span className="text-[19px] font-bold tracking-[-0.02em] text-ink">snip.</span>
        </div>

        <DialogTitle className="mt-5">
          {isRegister ? 'Create your account' : 'Welcome back'}
        </DialogTitle>
        <DialogDescription>
          {isRegister
            ? 'Save snippets, keep them private or public, and star the ones you like.'
            : 'Sign in to manage your snippets, stars and share links.'}
        </DialogDescription>

        <form className="mt-5 space-y-4" onSubmit={onSubmit}>
          {isRegister ? (
            <div className="space-y-1.5">
              <label htmlFor="auth-username" className="text-[11.5px] font-medium text-ink-subtle">
                Username
              </label>
              <Input
                id="auth-username"
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="alexr"
                autoComplete="username"
                required
                className={cn(fieldErrors.username && 'border-red-400 focus:border-red-500')}
              />
              {fieldErrors.username ? (
                <p className="text-[11px] text-red-600">{fieldErrors.username}</p>
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="auth-email" className="text-[11.5px] font-medium text-ink-subtle">
              Email
            </label>
            <Input
              id="auth-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
              className={cn(fieldErrors.email && 'border-red-400 focus:border-red-500')}
            />
            {fieldErrors.email ? (
              <p className="text-[11px] text-red-600">{fieldErrors.email}</p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="auth-password" className="text-[11.5px] font-medium text-ink-subtle">
              Password
            </label>
            <Input
              id="auth-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
              minLength={isRegister ? 8 : undefined}
              className={cn(fieldErrors.password && 'border-red-400 focus:border-red-500')}
            />
            {fieldErrors.password ? (
              <p className="text-[11px] text-red-600">{fieldErrors.password}</p>
            ) : null}
          </div>

          {generalError ? (
            <div className="rounded-lg bg-[#FEF2F2] px-3 py-2 text-[11.5px] leading-relaxed text-red-700">
              {generalError}
            </div>
          ) : null}

          <Button type="submit" variant="primary" className="h-10 w-full" disabled={submitting}>
            {submitting ? 'Working…' : isRegister ? 'Create account' : 'Sign in'}
          </Button>
        </form>

        <p className="mt-4 text-center text-[11.5px] text-ink-faint">
          {isRegister ? 'Already have an account?' : 'New to snip.?'}{' '}
          <button
            type="button"
            className="font-semibold text-brand transition-colors hover:text-brand-hover"
            onClick={() => setAuthMode(isRegister ? 'login' : 'register')}
          >
            {isRegister ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </DialogContent>
    </Dialog>
  )
}

import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

import { cn } from '@/lib/utils'

type ToastVariant = 'default' | 'success' | 'error'

interface ToastOptions {
  title: string
  description?: string
  variant?: ToastVariant
}

interface ToastRecord extends ToastOptions {
  id: string
}

interface ToastContextValue {
  toast: (options: ToastOptions) => void
  dismiss: (id: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const icons = {
  default: Info,
  success: CheckCircle2,
  error: AlertCircle,
}

const iconColors = {
  default: 'text-brand',
  success: 'text-emerald-600',
  error: 'text-red-600',
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([])
  const timers = useRef(new Map<string, number>())

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
    const timer = timers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      timers.current.delete(id)
    }
  }, [])

  const toast = useCallback(
    (options: ToastOptions) => {
      const id = crypto.randomUUID()
      setToasts((current) => [...current, { ...options, id }].slice(-3))
      const timer = window.setTimeout(() => dismiss(id), 3800)
      timers.current.set(id, timer)
    },
    [dismiss],
  )

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer))
      pending.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast, dismiss }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[360px] max-w-[calc(100vw-2.5rem)] flex-col gap-2"
      >
        {toasts.map((item) => {
          const Icon = icons[item.variant ?? 'default']
          return (
            <div
              key={item.id}
              role="status"
              className="pointer-events-auto flex animate-toast-in items-start gap-3 rounded-xl border border-line bg-white p-3.5 shadow-popover"
            >
              <Icon
                aria-hidden
                className={cn('mt-0.5 h-4 w-4 shrink-0', iconColors[item.variant ?? 'default'])}
              />
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-semibold text-ink">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-subtle">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label="Dismiss notification"
                className="rounded p-0.5 text-ink-faint transition-colors hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used inside ToastProvider')
  }
  return context
}

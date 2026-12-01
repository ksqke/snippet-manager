import { AuthGate } from '@/components/auth/auth-gate'
import { AppTopbar } from '@/components/layout/app-topbar'

export function AuthRequiredPage({
  title,
  description,
  redirect,
}: {
  title: string
  description: string
  redirect: string
}) {
  return (
    <div className="min-h-screen bg-canvas">
      <AppTopbar variant="focus" title="Editor" backTo="/" />
      <main className="mx-auto w-full max-w-[1168px] px-6 py-16">
        <AuthGate title={title} description={description} redirect={redirect} />
      </main>
    </div>
  )
}

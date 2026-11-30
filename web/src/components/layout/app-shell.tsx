import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'

import { DiscoverTopbar } from '@/components/layout/discover-topbar'
import { Sidebar } from '@/components/layout/sidebar'
import { useUiStore } from '@/app/ui-store'

export function AppShell() {
  const mobileSidebarOpen = useUiStore((state) => state.mobileSidebarOpen)
  const setMobileSidebarOpen = useUiStore((state) => state.setMobileSidebarOpen)

  useEffect(() => {
    if (!mobileSidebarOpen) return

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMobileSidebarOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileSidebarOpen, setMobileSidebarOpen])

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] border-r border-line bg-white lg:block">
        <Sidebar />
      </aside>

      {mobileSidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[#111827]/40 animate-fade-in"
            onClick={() => setMobileSidebarOpen(false)}
            aria-hidden
          />
          <aside className="absolute inset-y-0 left-0 w-[272px] max-w-[85vw] border-r border-line bg-white shadow-popover">
            <Sidebar onNavigate={() => setMobileSidebarOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[248px]">
        <DiscoverTopbar onOpenMenu={() => setMobileSidebarOpen(true)} />
        <main id="main" className="mx-auto w-full max-w-[1200px] px-6 pb-16 lg:px-12">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

import { useSearchParams } from 'react-router-dom'

import { NewSnippetButton } from '@/components/auth/new-snippet-button'
import { AppTopbar } from '@/components/layout/app-topbar'

const scopeTitles: Record<string, string> = {
  all: 'Discover',
  mine: 'My snippets',
  starred: 'Starred',
}

export function DiscoverTopbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const [searchParams] = useSearchParams()
  const scope = searchParams.get('scope') ?? 'all'
  const title = scopeTitles[scope] ?? 'Discover'

  return (
    <AppTopbar
      variant="workspace"
      title={title}
      onOpenMenu={onOpenMenu}
      actions={<NewSnippetButton className="h-9 px-3.5" />}
    />
  )
}

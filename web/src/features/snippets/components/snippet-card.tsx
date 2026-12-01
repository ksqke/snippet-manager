import {
  ExternalLink,
  Link2,
  MoreHorizontal,
  Pencil,
  Star,
  StarOff,
} from 'lucide-react'
import { Link } from 'react-router-dom'

import { useUiStore } from '@/app/ui-store'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/ui/toast'
import { CodePreview } from '@/features/snippets/components/code-preview'
import { LanguageBadge } from '@/features/snippets/components/language-badge'
import { TagBadge } from '@/features/snippets/components/tag-badge'
import { useAuthStore } from '@/features/auth/auth-store'
import { useToggleStarMutation } from '@/features/snippets/queries'
import { useCopyToClipboard } from '@/hooks/use-copy-to-clipboard'
import { formatRelativeTime } from '@/lib/format'
import type { Snippet } from '@/types'

export function SnippetCard({ snippet }: { snippet: Snippet }) {
  const { toast } = useToast()
  const { copy } = useCopyToClipboard()
  const toggleStar = useToggleStarMutation()
  const currentUser = useAuthStore((state) => state.user)
  const openAuth = useUiStore((state) => state.openAuth)
  const href = `/s/${snippet.slug}`
  const isOwner = currentUser?.id === snippet.author.id

  function handleStar() {
    if (!currentUser) {
      openAuth('login')
      return
    }
    toggleStar.mutate({ id: snippet.id, slug: snippet.slug })
  }

  async function copyLink() {
    await copy(`${window.location.origin}${href}`)
    toast({
      title: 'Link copied',
      description: `${snippet.title} is ready to share.`,
      variant: 'success',
    })
  }

  return (
    <article className="group relative flex h-full min-h-[258px] flex-col rounded-xl border border-line bg-white p-3.5 shadow-card transition duration-150 hover:border-[#DCDCE1] hover:shadow-card-hover motion-safe:hover:-translate-y-0.5">
      <Link
        to={href}
        aria-label={`Open ${snippet.title}`}
        className="absolute inset-0 z-0 rounded-xl"
      />

      <div className="pointer-events-none relative z-10 flex h-full flex-col">
        <div className="flex items-start justify-between gap-2">
          <LanguageBadge language={snippet.language} />
          <div className="pointer-events-auto -mr-1.5 -mt-1">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for ${snippet.title}`}
                  className="h-7 w-7 text-ink-faint"
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                  <Link to={href}>
                    <ExternalLink className="h-3.5 w-3.5" />
                    Open snippet
                  </Link>
                </DropdownMenuItem>
                {isOwner ? (
                  <DropdownMenuItem asChild>
                    <Link to={`/snippets/${snippet.id}/edit`}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit snippet
                    </Link>
                  </DropdownMenuItem>
                ) : null}
                <DropdownMenuItem onSelect={() => void copyLink()}>
                  <Link2 className="h-3.5 w-3.5" />
                  Copy link
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  disabled={toggleStar.isPending}
                  onSelect={handleStar}
                >
                  {snippet.starredByMe ? (
                    <StarOff className="h-3.5 w-3.5" />
                  ) : (
                    <Star className="h-3.5 w-3.5" />
                  )}
                  {snippet.starredByMe ? 'Remove star' : 'Star snippet'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <h3 className="mt-1.5 line-clamp-1 text-[15.5px] font-semibold leading-[1.35] text-ink transition-colors group-hover:text-brand">
          {snippet.title}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[34px] text-[12.5px] leading-[1.35] text-ink-subtle">
          {snippet.description || 'No description yet.'}
        </p>

        <div className="mt-1 flex flex-wrap gap-1.5">
          {snippet.tags.slice(0, 4).map((tag) => (
            <TagBadge key={tag} tag={tag} />
          ))}
        </div>

        <CodePreview code={snippet.code} language={snippet.language} className="mt-2.5" />

        <div className="mt-auto flex items-center gap-2 pt-2">
          <Avatar user={snippet.author} size="xs" />
          <span className="truncate text-[11.5px] text-ink-subtle">{snippet.author.name}</span>
          <span className="ml-auto flex shrink-0 items-center gap-1 text-[11px] text-ink-faint">
            <Star className="h-3 w-3" aria-hidden />
            {snippet.stars}
          </span>
          <span className="shrink-0 text-[11px] text-ink-faint">
            {formatRelativeTime(snippet.updatedAt)}
          </span>
        </div>
      </div>
    </article>
  )
}

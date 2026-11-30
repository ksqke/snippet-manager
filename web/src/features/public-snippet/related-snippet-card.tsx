import { Star } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Avatar } from '@/components/ui/avatar'
import { LanguageBadge } from '@/features/snippets/components/language-badge'
import type { Snippet } from '@/types'

export function RelatedSnippetCard({ snippet }: { snippet: Snippet }) {
  return (
    <Link
      to={`/s/${snippet.slug}`}
      className="group flex min-h-[128px] flex-col rounded-xl border border-line bg-white p-4 shadow-card transition duration-150 hover:border-[#DCDCE1] hover:shadow-card-hover motion-safe:hover:-translate-y-0.5"
    >
      <h3 className="line-clamp-1 text-[13.5px] font-semibold text-ink transition-colors group-hover:text-brand">
        {snippet.title}
      </h3>
      <p className="mt-1 line-clamp-1 text-[11.5px] text-ink-subtle">
        {snippet.description || 'No description yet.'}
      </p>
      <div className="mt-3">
        <LanguageBadge language={snippet.language} />
      </div>
      <div className="mt-auto flex items-center gap-2 pt-3">
        <Avatar user={snippet.author} size="xs" />
        <span className="truncate text-[11px] text-ink-faint">{snippet.author.name}</span>
        <span className="ml-auto flex shrink-0 items-center gap-1 text-[11px] text-ink-faint">
          <Star className="h-3 w-3" aria-hidden />
          {snippet.stars}
        </span>
      </div>
    </Link>
  )
}

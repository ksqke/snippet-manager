import { Skeleton } from '@/components/ui/skeleton'

export function SnippetCardSkeleton() {
  return (
    <div className="flex min-h-[258px] flex-col rounded-xl border border-line bg-white p-3.5 shadow-card">
      <div className="flex items-center justify-between">
        <Skeleton className="h-[22px] w-24 rounded-full" />
        <Skeleton className="h-4 w-4 rounded" />
      </div>
      <Skeleton className="mt-3.5 h-4 w-2/3" />
      <Skeleton className="mt-2.5 h-3 w-full" />
      <Skeleton className="mt-1.5 h-3 w-4/5" />
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-[22px] w-16 rounded-full" />
        <Skeleton className="h-[22px] w-16 rounded-full" />
      </div>
      <Skeleton className="mt-4 h-[74px] w-full rounded-[10px] bg-[#E4E4E8]" />
      <div className="mt-auto flex items-center gap-2 pt-4">
        <Skeleton className="h-5 w-5 rounded-full" />
        <Skeleton className="h-3 w-24" />
        <Skeleton className="ml-auto h-3 w-10" />
      </div>
    </div>
  )
}

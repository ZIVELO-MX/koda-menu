import { Skeleton } from "@/components/ui/skeleton"

export function MenuSkeleton() {
  return (
    <div role="status" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <span className="sr-only">Cargando menú</span>
      <Skeleton className="h-8 w-40 motion-reduce:animate-none" />
      <Skeleton className="h-4 w-52 max-w-full motion-reduce:animate-none" />
      <Skeleton className="aspect-[16/7] w-full motion-reduce:animate-none" />
    </div>
  )
}

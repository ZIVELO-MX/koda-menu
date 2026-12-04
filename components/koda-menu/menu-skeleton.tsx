import { Skeleton } from "@/components/ui/skeleton"

export function MenuSkeleton({ pdf = false }: { pdf?: boolean }) {
  return (
    <div role="status" className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
      <span className="sr-only">{pdf ? "Cargando PDF" : "Cargando menú"}</span>
      {pdf ? (
        <Skeleton className="mx-auto aspect-[3/4] w-full max-w-sm motion-reduce:animate-none" />
      ) : (
        <>
          <Skeleton className="h-8 w-40 motion-reduce:animate-none" />
          <Skeleton className="h-4 w-52 max-w-full motion-reduce:animate-none" />
          <Skeleton className="aspect-[16/7] w-full motion-reduce:animate-none" />
        </>
      )}
    </div>
  )
}

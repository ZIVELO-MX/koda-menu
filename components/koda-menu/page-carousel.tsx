"use client"

import { useRef, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function PageControls({ page, count, disabled = false, onTurn }: {
  page: number
  count: number
  disabled?: boolean
  onTurn: (direction: "previous" | "next") => void
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant="outline" aria-label="Página anterior" disabled={disabled || page === 1} onClick={() => onTurn("previous")}><ChevronLeft aria-hidden /></Button>
      <p aria-live="polite" className="text-sm tabular-nums">Página {page} de {count}</p>
      <Button variant="outline" aria-label="Página siguiente" disabled={disabled || page === count} onClick={() => onTurn("next")}><ChevronRight aria-hidden /></Button>
    </div>
  )
}

export function PageCarousel({ count, gap, renderPage }: { count: number; gap: number; renderPage: (index: number) => ReactNode }) {
  const track = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)

  function goTo(next: number) {
    const viewport = track.current
    if (!viewport || next < 1 || next > count) return
    viewport.scrollTo({ left: (next - 1) * (viewport.clientWidth + gap) })
  }

  return (
    <div className="space-y-3">
      {count > 1 ? <PageControls page={page} count={count} onTurn={direction => goTo(page + (direction === "next" ? 1 : -1))} /> : null}
      <div ref={track} style={{ columnGap: gap }} tabIndex={0} role="region" aria-label="Páginas del PDF en horizontal"
        className="flex snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring"
        onScroll={event => {
          const { scrollLeft, clientWidth } = event.currentTarget
          if (clientWidth) setPage(Math.min(count, Math.max(1, Math.round(scrollLeft / (clientWidth + gap)) + 1)))
        }}
        onKeyDown={event => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
          event.preventDefault()
          goTo(page + (event.key === "ArrowRight" ? 1 : -1))
        }}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="w-full shrink-0 snap-start" aria-hidden={page !== index + 1}>
            {Math.abs(index + 1 - page) <= 1 ? renderPage(index) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

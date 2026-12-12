"use client"

import { useEffect, useRef, useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import type { PageFlip as Flipbook } from "@gullabs/flipbook-core"
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import { Button } from "@/components/ui/button"
import { MAX_PDF_PAGES } from "@/lib/koda-menu/model"
import { openMenuPdf } from "@/lib/koda-menu/pdf"
import { MenuSkeleton } from "./menu-skeleton"

function PdfPage({ document, pageNumber, eager }: { document: PDFDocumentProxy; pageNumber: number; eager?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    let render: RenderTask | undefined
    let cancelled = false
    function renderPage(canvas: HTMLCanvasElement) {
      void document.getPage(pageNumber).then(page => {
        if (cancelled) return
        const natural = page.getViewport({ scale: 1 })
        const viewport = page.getViewport({ scale: Math.min(2, 1200 / Math.max(natural.width, natural.height)) })
        canvas.width = viewport.width
        canvas.height = viewport.height
        render = page.render({ canvas, viewport })
        return render.promise
      }).catch(() => { if (!cancelled) setFailed(true) })
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return
      observer.disconnect()
      renderPage(element)
    }, { rootMargin: "300px" })
    if (eager || pageNumber === 1) renderPage(element)
    else observer.observe(element)
    return () => {
      cancelled = true
      observer.disconnect()
      render?.cancel()
    }
  }, [document, pageNumber, eager])

  return (
    <figure>
      {failed
        ? <p role="alert" className="rounded-lg border bg-card p-4">No se pudo mostrar la página {pageNumber}.</p>
        : <canvas ref={canvas} className="mx-auto block h-auto max-w-full rounded-sm border bg-white shadow-sm" role="img" aria-label={`Página ${pageNumber} del PDF de la carta`} />}
    </figure>
  )
}

function PdfBook({ pdf }: { pdf: PDFDocumentProxy }) {
  const host = useRef<HTMLDivElement>(null)
  const reader = useRef<Flipbook | null>(null)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState<"loading" | "ready" | "static">(pdf.numPages === 1 ? "static" : "loading")
  const [flipping, setFlipping] = useState(false)

  useEffect(() => {
    const container = host.current
    if (!container || pdf.numPages === 1) return

    const bookElement = window.document.createElement("div")
    const images: string[] = []
    const leaves: HTMLElement[] = []
    let active = true
    let render: RenderTask | undefined
    let book: Flipbook | undefined

    async function prepare() {
      const { PageFlip, SizeMode, FlippingState } = await import("@gullabs/flipbook-core")
      let height = 586
      for (let number = 1; number <= pdf.numPages; number++) {
        if (!active) return
        const pdfPage = await pdf.getPage(number)
        if (!active) return
        const natural = pdfPage.getViewport({ scale: 1 })
        if (number === 1) height = Math.round(Math.min(740, Math.max(200, 440 * natural.height / natural.width)))
        const viewport = pdfPage.getViewport({ scale: Math.min(2, 1100 / Math.max(natural.width, natural.height)) })
        const canvas = window.document.createElement("canvas")
        canvas.width = viewport.width
        canvas.height = viewport.height
        render = pdfPage.render({ canvas, viewport })
        await render.promise
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/jpeg", 0.9))
        canvas.width = canvas.height = 0
        if (!active) return
        if (!blob) throw new Error("No se pudo preparar la página.")

        const leaf = window.document.createElement("div")
        const image = window.document.createElement("img")
        const url = URL.createObjectURL(blob)
        images.push(url)
        image.src = url
        image.alt = `Página ${number} del PDF de la carta`
        image.className = "pointer-events-none size-full object-contain"
        image.draggable = false
        leaf.append(image)
        leaves.push(leaf)
      }
      if (!active) return

      container?.append(bookElement)
      book = new PageFlip(bookElement, {
        width: 440, height, sizing: SizeMode.RESPONSIVE, minWidth: 225, maxWidth: 440,
        minHeight: 100, maxHeight: height, hardCovers: false, allowTouchScroll: true,
        foldCornerOnHover: false,
        respectReducedMotion: true, flippingTime: 650, maxShadowOpacity: 0.4,
      })
      reader.current = book
      book.on("flip", event => { if (active) setPage(event.data.page + 1) })
      book.on("changeState", event => { if (active) setFlipping(event.data.state === FlippingState.FLIPPING) })
      book.on("ready", () => { if (active) setStatus("ready") })
      book.loadFromHTML(leaves)
    }

    function dispose() {
      if (!active) return
      active = false
      render?.cancel()
      book?.destroy()
      bookElement.remove()
      images.forEach(url => URL.revokeObjectURL(url))
      reader.current = null
    }

    void prepare().catch(() => {
      if (!active) return
      dispose()
      setStatus("static")
      setFlipping(false)
    })
    return dispose
  }, [pdf])

  function turn(direction: "previous" | "next") {
    const book = reader.current
    if (book) {
      if (direction === "next") book.flipNext()
      else book.flipPrev()
    } else {
      setPage(current => current + (direction === "next" ? 1 : -1))
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" aria-label="Página anterior" disabled={status === "loading" || flipping || page === 1} onClick={() => turn("previous")}><ChevronLeft aria-hidden /></Button>
        <p aria-live="polite" className="text-sm tabular-nums">Página {page} de {pdf.numPages}</p>
        <Button variant="outline" aria-label="Página siguiente" disabled={status === "loading" || flipping || page === pdf.numPages} onClick={() => turn("next")}><ChevronRight aria-hidden /></Button>
      </div>
      {status === "loading" ? <MenuSkeleton pdf /> : null}
      <div ref={host} className="mx-auto w-full max-w-[440px] overflow-hidden" />
      {status === "static" ? <PdfPage key={page} document={pdf} pageNumber={page} eager /> : null}
    </div>
  )
}

function PdfHorizontal({ pdf }: { pdf: PDFDocumentProxy }) {
  const track = useRef<HTMLDivElement>(null)
  const [page, setPage] = useState(1)

  function goTo(next: number) {
    const viewport = track.current
    if (!viewport || next < 1 || next > pdf.numPages) return
    viewport.scrollTo({ left: (next - 1) * viewport.clientWidth })
  }

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" size="icon" aria-label="Página anterior" disabled={page === 1} onClick={() => goTo(page - 1)}>
          <ChevronLeft aria-hidden />
        </Button>
        <p aria-live="polite" className="text-sm tabular-nums text-muted-foreground">{page} de {pdf.numPages}</p>
        <Button variant="outline" size="icon" aria-label="Página siguiente" disabled={page === pdf.numPages} onClick={() => goTo(page + 1)}>
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <div ref={track} tabIndex={0} role="region" aria-label="Páginas del PDF en horizontal"
        className="flex snap-x snap-mandatory items-start overflow-x-auto overscroll-x-contain rounded-md border bg-muted/30 focus-visible:outline-2 focus-visible:outline-ring"
        onScroll={event => {
          const { scrollLeft, clientWidth } = event.currentTarget
          if (clientWidth) setPage(Math.min(pdf.numPages, Math.max(1, Math.round(scrollLeft / clientWidth) + 1)))
        }}
        onKeyDown={event => {
          if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return
          event.preventDefault()
          goTo(page + (event.key === "ArrowRight" ? 1 : -1))
        }}>
        {Array.from({ length: pdf.numPages }, (_, index) => (
          <div key={index} className="w-full shrink-0 snap-start p-2" aria-hidden={page !== index + 1}>
            {Math.abs(index + 1 - page) <= 1 ? <PdfPage document={pdf} pageNumber={index + 1} eager /> : null}
          </div>
        ))}
      </div>
    </div>
  )
}

export default function PdfMenu({ data, name, format, gap }: { data: string; name: string; format: "continuous" | "horizontal" | "book"; gap: number }) {
  const [document, setDocument] = useState<PDFDocumentProxy>()
  const [error, setError] = useState(false)

  useEffect(() => {
    const loading = openMenuPdf(data)
    let active = true
    void loading.promise.then(value => {
      if (!active) return
      if (value.numPages > MAX_PDF_PAGES) setError(true)
      else setDocument(value)
    }).catch(() => { if (active) setError(true) })
    return () => {
      active = false
      void loading.destroy().catch(() => {})
    }
  }, [data])

  if (error) return <p role="alert">No se pudo abrir el PDF.</p>
  if (!document) return <MenuSkeleton pdf />
  return (
    <section className="mx-auto max-w-3xl space-y-4" aria-label="Carta en PDF">
      {format === "book" ? (
        <PdfBook key={document.fingerprints[0]} pdf={document} />
      ) : format === "horizontal" ? (
        <PdfHorizontal pdf={document} />
      ) : (
        <div className="grid" style={{ gap }}>
          {Array.from({ length: document.numPages }, (_, index) => <PdfPage key={index} document={document} pageNumber={index + 1} />)}
        </div>
      )}
      <Button asChild variant="outline"><a download={name} href={`data:application/pdf;base64,${data}`}>Descargar PDF</a></Button>
    </section>
  )
}

export function PdfThumbnail({ data, onPages }: { data: string; onPages: (pages: number) => void }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let current = true
    const request = openMenuPdf(data)
    void request.promise.then(document => {
      if (current) {
        setPdf(document)
        onPages(document.numPages)
      }
    }).catch(() => { if (current) setFailed(true) })
    return () => {
      current = false
      void request.destroy().catch(() => {})
    }
  }, [data, onPages])

  if (failed) return <p className="p-2 text-xs text-muted-foreground">Vista previa no disponible</p>
  return pdf ? <PdfPage document={pdf} pageNumber={1} eager /> : <div className="aspect-[3/4] animate-pulse bg-muted motion-reduce:animate-none" />
}

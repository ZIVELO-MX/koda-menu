"use client"

import { useEffect, useRef, useState } from "react"
import { FileWarning } from "lucide-react"
import type { PageFlip as Flipbook } from "@gullabs/flipbook-core"
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist"
import { Button } from "@/components/ui/button"
import { MAX_PDF_PAGES } from "@/lib/koda-menu/model"
import { hasSmallText, openMenuPdf, readPageText } from "@/lib/koda-menu/pdf"
import { MenuLoader } from "./menu-loader"
import { MenuStatus } from "./menu-status"
import { PageCarousel, PageControls } from "./page-carousel"

function PdfPage({ document, pageNumber, eager, pageBorder = 1, pageRadius = 4, fillWidth = false, readable = true, onReady }: { document: PDFDocumentProxy; pageNumber: number; eager?: boolean; pageBorder?: number; pageRadius?: number; fillWidth?: boolean; readable?: boolean; onReady?: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  const [text, setText] = useState("")
  const [drawn, setDrawn] = useState(false)
  const waiting = readable && !drawn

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
        void readPageText(page).then(value => { if (!cancelled) setText(value) }, () => {})
        return render.promise.then(() => { if (cancelled) return; setDrawn(true); onReady?.() })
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
  }, [document, pageNumber, eager, onReady])

  return (
    <figure className="relative">
      {failed
        ? <p role="alert" className="rounded-lg border bg-card p-4">No se pudo mostrar la página {pageNumber}.</p>
        : <>
          {waiting ? <MenuLoader /> : null}
          <canvas ref={canvas} className={`rounded-sm border border-border bg-white shadow-sm ${waiting ? "absolute inset-0 size-full opacity-0" : `mx-auto block h-auto max-w-full ${fillWidth ? "w-full" : ""}`}`} style={{ borderWidth: pageBorder, borderRadius: pageRadius }} role="img" aria-label={`Página ${pageNumber} del PDF de la carta`} />
        </>}
      {readable && text ? <figcaption className="sr-only">{text}</figcaption> : null}
    </figure>
  )
}

function PdfBook({ pdf, pageButtons = true, onReady }: { pdf: PDFDocumentProxy; pageButtons?: boolean; onReady?: () => void }) {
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
      book.on("ready", () => {
        if (!active) return
        setStatus("ready")
        onReady?.()
      })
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
  }, [pdf, onReady])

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
      {/* Sin la animación del libro, los botones son la única forma de cambiar de página. */}
      <PageControls page={page} count={pdf.numPages} buttons={pageButtons || status === "static"} disabled={status === "loading" || flipping} onTurn={turn} />
      {status === "loading" ? <MenuLoader className="mx-auto max-w-[440px]" /> : null}
      <div ref={host} className="mx-auto w-full max-w-[440px] overflow-hidden" />
      {status === "static" ? <PdfPage key={page} document={pdf} pageNumber={page} eager onReady={onReady} /> : null}
    </div>
  )
}

export default function PdfMenu({ data, format, gap, pageBorder = 1, pageRadius = 4, pageWidth = 100, pageButtons, onReady }: { data: string; format: "continuous" | "horizontal" | "book"; gap: number; pageBorder?: number; pageRadius?: number; pageWidth?: number; pageButtons?: boolean; onReady?: () => void }) {
  const [document, setDocument] = useState<PDFDocumentProxy>()
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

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
  }, [data, attempt])

  if (error) return (
    <MenuStatus icon={FileWarning} title="No pudimos mostrar la carta" className="mx-1.5 my-3"
      description="Revisa tu conexión e inténtalo de nuevo. Si continúa, pide la carta al personal.">
      <Button variant="outline" onClick={() => { setError(false); setAttempt(current => current + 1) }}>Reintentar</Button>
    </MenuStatus>
  )
  if (!document) return <div className="mx-auto max-w-3xl" style={{ width: `${pageWidth}%` }}><MenuLoader className={format === "book" ? "mx-auto max-w-[440px]" : undefined} /></div>
  return (
    <section className="mx-auto max-w-3xl" style={{ width: `${pageWidth}%` }} aria-label="Carta en PDF">
      {format === "book" ? (
        <PdfBook key={document.fingerprints[0]} pdf={document} pageButtons={pageButtons} onReady={onReady} />
      ) : format === "horizontal" ? (
        <PageCarousel count={document.numPages} gap={gap} buttons={pageButtons} renderPage={index => (
          <PdfPage document={document} pageNumber={index + 1} pageBorder={pageBorder} pageRadius={pageRadius} fillWidth eager onReady={index === 0 ? onReady : undefined} />
        )} />
      ) : (
        <div className="grid" style={{ gap }}>
          {Array.from({ length: document.numPages }, (_, index) => <PdfPage key={index} document={document} pageNumber={index + 1} pageBorder={pageBorder} pageRadius={pageRadius} fillWidth onReady={index === 0 ? onReady : undefined} />)}
        </div>
      )}
    </section>
  )
}

export function PdfThumbnail({ data, onPages, onSmallText }: { data: string; onPages: (pages: number) => void; onSmallText: (small: boolean) => void }) {
  const [pdf, setPdf] = useState<PDFDocumentProxy>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let current = true
    const request = openMenuPdf(data)
    void request.promise.then(document => {
      if (current) {
        setPdf(document)
        onPages(document.numPages)
        void hasSmallText(document).then(small => { if (current) onSmallText(small) }, () => {})
      }
    }).catch(() => { if (current) setFailed(true) })
    return () => {
      current = false
      void request.destroy().catch(() => {})
    }
  }, [data, onPages, onSmallText])

  if (failed) return <p className="p-2 text-xs text-muted-foreground">Vista previa no disponible</p>
  return pdf ? <PdfPage document={pdf} pageNumber={1} eager readable={false} /> : <div className="aspect-[3/4] animate-pulse bg-muted motion-reduce:animate-none" />
}

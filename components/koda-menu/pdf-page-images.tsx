"use client"

import { useState } from "react"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import type { PdfPageImage } from "@/lib/koda-menu/model"
import { MenuLoader } from "./menu-loader"
import { PageCarousel } from "./page-carousel"

function PageImage({ page, number, border, radius, onReady }: {
  page: PdfPageImage
  number: number
  border: number
  radius: number
  onReady?: () => void
}) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  return (
    <figure className="relative isolate">
      {failed
        ? <div role="alert" className="space-y-3 rounded-lg border bg-card p-4 text-center">
          <p>No se pudo mostrar la página {number}.</p>
          <Button variant="outline" onClick={() => setFailed(false)}>Reintentar</Button>
        </div>
        : <>
          {/* Detrás de la imagen: si la página carga antes que el código, no la tapa. */}
          {loaded ? null : <MenuLoader className="absolute inset-0 -z-10 aspect-auto h-full" />}
          <Image src={page.url} width={page.width} height={page.height} alt={`Página ${number} del PDF de la carta`}
          unoptimized loading={number === 1 ? "eager" : "lazy"} fetchPriority={number === 1 ? "high" : undefined}
          onLoad={event => { if (event.currentTarget.naturalWidth) { setLoaded(true); onReady?.() } }}
          onError={() => setFailed(true)}
          className="block h-auto w-full border-border shadow-sm" style={{ borderWidth: border, borderRadius: radius }} />
        </>}
      {page.text ? <figcaption className="sr-only">{page.text}</figcaption> : null}
    </figure>
  )
}

export function PdfPageImages({ pages, format, gap, pageBorder = 1, pageRadius = 4, pageWidth = 100, pageButtons, onReady }: {
  pages: PdfPageImage[]
  format: "continuous" | "horizontal"
  gap: number
  pageBorder?: number
  pageRadius?: number
  pageWidth?: number
  pageButtons?: boolean
  onReady: () => void
}) {
  const renderPage = (index: number) => (
    <PageImage key={pages[index].url} page={pages[index]} number={index + 1} border={pageBorder} radius={pageRadius} onReady={index === 0 ? onReady : undefined} />
  )
  return (
    <section className="mx-auto max-w-3xl" style={{ width: `${pageWidth}%` }} aria-label="Carta en PDF">
      {format === "horizontal"
        ? <PageCarousel count={pages.length} gap={gap} buttons={pageButtons} renderPage={renderPage} />
        : <div className="grid" style={{ gap }}>{pages.map((_, index) => renderPage(index))}</div>}
    </section>
  )
}

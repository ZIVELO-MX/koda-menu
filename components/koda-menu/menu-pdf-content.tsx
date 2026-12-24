"use client"

import { useRef, useState } from "react"
import dynamic from "next/dynamic"
import { Download, Ellipsis, FileUp, Replace, Smartphone, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { MAX_PDF_PAGES, menuPdfSource, type MenuDraft } from "@/lib/koda-menu/model"
import { readMenuPdf } from "@/lib/koda-menu/pdf-upload"

const PdfThumbnail = dynamic(() => import("./pdf-menu").then(module => module.PdfThumbnail), {
  ssr: false,
  loading: () => <div className="aspect-[3/4] animate-pulse bg-muted motion-reduce:animate-none" />,
})

export function MenuPdfContent({ pdf, onChange }: { pdf: MenuDraft["pdf"]; onChange: (pdf: MenuDraft["pdf"]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState("")

  async function upload(file: File) {
    if (busy) return
    setBusy(true)
    setError("")
    try {
      const next = await readMenuPdf(file)
      onChange(next)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo revisar el PDF.")
    } finally {
      setBusy(false)
    }
  }


  return (
    <Card className="shadow-none">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Carta en PDF</CardTitle>
        {pdf ? <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label="Acciones del PDF" disabled={busy}><Ellipsis aria-hidden /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => input.current?.click()}><Replace aria-hidden /> Reemplazar PDF</DropdownMenuItem>
            <DropdownMenuItem asChild><a download={pdf.name} href={"url" in pdf ? pdf.url : `data:application/pdf;base64,${pdf.data}`}><Download aria-hidden /> Descargar PDF</a></DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={() => { onChange(null); setError("") }}><Trash2 aria-hidden /> Eliminar PDF</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu> : null}
      </CardHeader>
      <CardContent className="space-y-3">
        <input ref={input} type="file" accept="application/pdf,.pdf" aria-label="Archivo PDF" hidden disabled={busy}
          onChange={event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ""
            if (file) void upload(file)
          }} />
        {pdf ? (
          <MenuPdfSummary key={menuPdfSource(pdf)} pdf={pdf} />
        ) : (
          <div className={`grid min-h-40 place-items-center rounded-lg border border-dashed p-4 text-center ${dragging ? "border-primary bg-primary/5" : "bg-muted/40"}`}
            onDragOver={event => { event.preventDefault(); setDragging(true) }}
            onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false) }}
            onDrop={event => {
              event.preventDefault()
              setDragging(false)
              const file = event.dataTransfer.files[0]
              if (file) void upload(file)
            }}>
            <div className="space-y-2">
              <Button variant="outline" disabled={busy} onClick={() => input.current?.click()}><FileUp aria-hidden /> Subir PDF</Button>
              <p className="text-sm text-muted-foreground">O arrastra el archivo aquí. Hasta 10 MB y {MAX_PDF_PAGES} páginas.</p>
            </div>
          </div>
        )}
        {busy ? <p role="status" className="text-sm text-muted-foreground">Revisando PDF…</p> : null}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      </CardContent>
    </Card>
  )
}

export function MenuPdfSummary({ pdf }: { pdf: NonNullable<MenuDraft["pdf"]> }) {
  const [pages, setPages] = useState<number>()
  const [smallText, setSmallText] = useState(false)
  const bytes = "bytes" in pdf ? pdf.bytes : Math.floor(pdf.data.length * 3 / 4) - (pdf.data.match(/=+$/)?.[0].length ?? 0)
  const size = bytes >= 1024 ** 2 ? `${(bytes / 1024 ** 2).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`

  return (
    <div className="flex items-start gap-4">
      <div className="w-20 shrink-0 overflow-hidden rounded-md border bg-muted sm:w-24">
        <PdfThumbnail key={menuPdfSource(pdf)} data={menuPdfSource(pdf)} onPages={setPages} onSmallText={setSmallText} />
      </div>
      <div className="min-w-0 space-y-2">
        <p className="break-all font-medium">{pdf.name}</p>
        <p className="text-sm text-muted-foreground">{pages ? `${pages} ${pages === 1 ? "página" : "páginas"} · ` : ""}{size}</p>
        {pdf.updatedAt ? <p className="text-xs text-muted-foreground">Actualizado el {new Intl.DateTimeFormat("es-MX", { dateStyle: "medium", timeZone: "America/Mexico_City" }).format(new Date(pdf.updatedAt))}</p> : null}
        {smallText ? <p role="status" className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
          <Smartphone className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>La letra se verá muy pequeña en un celular. Te conviene subir una versión vertical, de una sola columna y con letra más grande. También puedes subir el tamaño de la carta a 100 % en Diseño.</span>
        </p> : null}
      </div>
    </div>
  )
}

"use client"

import Image from "next/image"
import { useRef, useState } from "react"
import { ArrowLeft, ArrowRight, Ellipsis, GripVertical, ImagePlus, Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { resizePhoto } from "@/lib/koda-menu/files"

export function MenuCoverImages({ images, onChange, onBusyChange, logo = false }: {
  images: string[]
  onChange: (images: string[]) => void
  onBusyChange: (busy: boolean) => void
  logo?: boolean
}) {
  const input = useRef<HTMLInputElement>(null)
  const replaceIndex = useRef<number | null>(null)
  const dragged = useRef<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const limit = logo ? 1 : 5

  function select(index: number | null) {
    replaceIndex.current = index
    if (!input.current) return
    input.current.multiple = !logo && index === null
    input.current.click()
  }

  function move(from: number, to: number) {
    if (from === to || to < 0 || to >= images.length) return
    const next = [...images]
    const [image] = next.splice(from, 1)
    next.splice(to, 0, image)
    onChange(next)
  }

  async function load(files: File[]) {
    const index = replaceIndex.current
    if (busy || !files.length) return
    setError("")
    if (index === null && files.length + images.length > limit) {
      setError(`Puedes agregar hasta ${limit} imágenes.`)
      return
    }
    setBusy(true)
    onBusyChange(true)
    try {
      const photos = await Promise.all(files.map(resizePhoto))
      onChange(index === null ? [...images, ...photos] : images.map((image, position) => position === index ? photos[0] : image))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cargar la imagen.")
    } finally {
      setBusy(false)
      onBusyChange(false)
    }
  }

  return (
    <div className="space-y-3">
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label={logo ? "Archivo del logo" : "Archivos del carrusel"} className="hidden" tabIndex={-1} disabled={busy}
        onChange={event => {
          const files = Array.from(event.currentTarget.files ?? [])
          event.currentTarget.value = ""
          void load(files)
        }} />
      {!logo ? <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{images.length} de {limit} imágenes</span>
        {images.length > 1 ? <span className="inline-flex items-center gap-1"><GripVertical className="size-3.5" aria-hidden /> Arrastra para reordenar</span> : null}
      </div> : null}
      <div className={logo ? "flex flex-wrap items-center gap-3" : "grid grid-cols-2 gap-2 min-[460px]:grid-cols-3"}>
        {images.map((src, index) => (
          <div key={index} className={logo ? "flex flex-wrap items-center gap-2" : "min-w-0"}
            draggable={!logo && images.length > 1 && !busy}
            onDragStart={event => {
              dragged.current = index
              event.dataTransfer.effectAllowed = "move"
              event.dataTransfer.setData("text/plain", String(index))
            }}
            onDragOver={event => {
              if (dragged.current === null) return
              event.preventDefault()
              setDropIndex(index)
            }}
            onDrop={event => {
              if (dragged.current === null) return
              event.preventDefault()
              move(dragged.current, index)
              dragged.current = null
              setDropIndex(undefined)
            }}
            onDragEnd={() => { dragged.current = null; setDropIndex(undefined) }}>
            <div className={`relative overflow-hidden rounded-lg border bg-muted ${logo ? "size-16" : "aspect-video"} ${dropIndex === index ? "ring-2 ring-primary" : ""}`}>
              <Image src={src} alt={logo ? "Logo del negocio" : `Imagen ${index + 1}`} fill unoptimized draggable={false}
                sizes={logo ? "64px" : "160px"} className={logo ? "object-contain p-1" : "object-cover"} />
              {!logo ? <span className="absolute top-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">{index + 1}</span> : null}
              {!logo ? <DropdownMenu>
                <DropdownMenuTrigger asChild><Button variant="outline" size="icon-sm" disabled={busy} className="absolute top-1 right-1 size-7" aria-label={`Acciones de imagen ${index + 1}`}><Ellipsis aria-hidden /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => select(index)}><Pencil aria-hidden /> Reemplazar</DropdownMenuItem>
                  <DropdownMenuItem disabled={index === 0} onSelect={() => move(index, index - 1)}><ArrowLeft aria-hidden /> Mover antes</DropdownMenuItem>
                  <DropdownMenuItem disabled={index + 1 === images.length} onSelect={() => move(index, index + 1)}><ArrowRight aria-hidden /> Mover después</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => onChange(images.filter((_, position) => position !== index))}><Trash2 aria-hidden /> Eliminar</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu> : null}
            </div>
            {logo ? <>
              <Button variant="outline" size="sm" disabled={busy} onClick={() => select(index)}>Cambiar logo</Button>
              <Button variant="ghost" size="icon-sm" disabled={busy} aria-label="Eliminar logo" onClick={() => onChange([])}><Trash2 aria-hidden /></Button>
            </> : null}
          </div>
        ))}
        {images.length < limit ? <Button variant="outline" disabled={busy} onClick={() => select(null)}
          className={logo ? "shadow-none" : "h-auto aspect-video flex-col gap-1 whitespace-normal border-dashed bg-transparent px-2 text-xs shadow-none"}>
          <ImagePlus aria-hidden /> {logo ? "Subir logo" : "Agregar imagen"}
        </Button> : null}
      </div>
      {busy ? <p role="status" className="text-xs text-muted-foreground">Preparando imágenes…</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </div>
  )
}

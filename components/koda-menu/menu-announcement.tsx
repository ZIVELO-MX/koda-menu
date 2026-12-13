"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { CalendarDays, Ellipsis, Eye, ImageIcon, Megaphone, Pencil, Plus, Trash2, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Switch } from "@/components/ui/switch"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger, lineTabsClass, lineTabClass } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { isAnnouncementInDateRange, isValidAnnouncement, mxn, type MenuAnnouncement } from "@/lib/koda-menu/model"
import { resizePhoto } from "@/lib/koda-menu/files"
import { MenuField } from "./menu-fields"

export function AnnouncementDialog({ announcement, open, onOpenChange }: {
  announcement: MenuAnnouncement
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="menu-announcement-dialog max-h-[90dvh] overflow-y-auto pt-3 motion-reduce:animate-none">
        <div className="flex justify-end">
          <DialogClose asChild>
            <Button variant="outline" size="icon" aria-label="Cerrar"><X aria-hidden /></Button>
          </DialogClose>
        </div>
        {announcement.photo ? (
          <Image src={announcement.photo} alt="" width={800} height={450} unoptimized
            className="aspect-video w-full rounded-lg object-cover" />
        ) : null}
        <DialogHeader className={!announcement.title.trim() && !announcement.description.trim() ? "sr-only" : undefined}>
          <DialogTitle className={!announcement.title.trim() ? "sr-only" : undefined}>{announcement.title.trim() || "Anuncio"}</DialogTitle>
          <DialogDescription className={!announcement.description.trim() ? "sr-only" : undefined}>
            {announcement.description.trim() || "Anuncio del establecimiento"}
          </DialogDescription>
        </DialogHeader>
        {announcement.price !== undefined ? <p className="flex items-baseline gap-2 text-lg font-semibold">
          {mxn.format(announcement.price)}
          {announcement.originalPrice !== undefined ? <s className="text-sm font-normal text-muted-foreground">{mxn.format(announcement.originalPrice)}</s> : null}
        </p> : null}
        <DialogFooter className="items-center gap-3 pt-1 sm:flex-col sm:justify-center">
          {/^https:\/\//i.test(announcement.link) ? (
            <Button variant="outline" asChild><a href={announcement.link} target="_blank" rel="noreferrer">Más información</a></Button>
          ) : null}
          <DialogClose asChild><Button>Ver carta</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PublicAnnouncement({ announcement }: { announcement: MenuAnnouncement }) {
  const [open, setOpen] = useState(false)
  const { id, startsOn, endsOn } = announcement
  const key = `koda-menu:announcement:${id}`

  useEffect(() => {
    if (!isAnnouncementInDateRange({ startsOn, endsOn })) return

    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, "seen")
    } catch {
      // Storage can be blocked by the visitor's browser.
    }
    setOpen(true)
  }, [key, startsOn, endsOn])

  return <AnnouncementDialog announcement={announcement} open={open} onOpenChange={setOpen} />
}

export function AnnouncementThumbnail({ announcement }: { announcement: MenuAnnouncement }) {
  return (
    <div className="relative grid aspect-video w-24 shrink-0 place-items-center overflow-hidden rounded-md border bg-muted sm:w-32">
      {announcement.photo
        ? <Image src={announcement.photo} alt="" fill sizes="128px" unoptimized className="object-cover" />
        : <ImageIcon aria-hidden className="size-5 text-muted-foreground" />}
    </div>
  )
}

const shortDate = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", timeZone: "UTC" })

function formatValidity({ startsOn, endsOn }: MenuAnnouncement) {
  if (startsOn && endsOn) return `${shortDate.format(new Date(startsOn))} – ${shortDate.format(new Date(endsOn))}`
  if (startsOn) return `Desde ${shortDate.format(new Date(startsOn))}`
  if (endsOn) return `Hasta ${shortDate.format(new Date(endsOn))}`
  return "Sin fecha"
}

export function MenuAnnouncementSettings({ announcements, onChange }: {
  announcements: MenuAnnouncement[]
  onChange: (announcements: MenuAnnouncement[]) => void
}) {
  const [filter, setFilter] = useState("all")
  const [editing, setEditing] = useState<MenuAnnouncement>()
  const [preview, setPreview] = useState<MenuAnnouncement>()
  const [removing, setRemoving] = useState<MenuAnnouncement>()
  const [error, setError] = useState("")
  const [photoBusy, setPhotoBusy] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const newButton = useRef<HTMLButtonElement>(null)
  const visible = announcements.filter(item => filter === "all" || item.enabled === (filter === "active"))

  function rememberFocus() {
    if (document.activeElement instanceof HTMLElement) returnFocus.current = document.activeElement
  }

  function restoreFocus(event: Event) {
    event.preventDefault()
    const target = returnFocus.current
    if (target?.isConnected) target.focus()
    else newButton.current?.focus()
  }

  function limitReached(id: string) {
    return announcements.some(item => item.enabled && item.id !== id)
  }

  function save(item: MenuAnnouncement) {
    if (item.startsOn && item.endsOn && item.startsOn > item.endsOn) {
      setError("La fecha de fin debe ser igual o posterior a la fecha de inicio.")
      return false
    }
    if (item.originalPrice !== undefined && (item.price === undefined || item.originalPrice < item.price)) {
      setError("El precio anterior debe ser igual o mayor que el promocional.")
      return false
    }
    if (!isValidAnnouncement(item)) {
      setError("Agrega una imagen o texto. Si incluyes un enlace, debe ser HTTPS.")
      return false
    }
    if (item.enabled && limitReached(item.id)) {
      setError("El plan gratuito permite un anuncio activo. Desactiva el anterior para activar este.")
      return false
    }
    onChange(announcements.some(current => current.id === item.id)
      ? announcements.map(current => current.id === item.id ? item : current)
      : [...announcements, item])
    setError("")
    return true
  }

  function edit(item?: MenuAnnouncement) {
    rememberFocus()
    setError("")
    setEditing(item ?? { id: crypto.randomUUID(), enabled: false, title: "", description: "", photo: null, link: "" })
  }

  return (
    <section>
      <Tabs value={filter} onValueChange={value => { setFilter(value); setError("") }} className="gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b">
          <TabsList aria-label="Filtrar anuncios" className={`${lineTabsClass} w-auto border-b-0`}>
            <TabsTrigger value="all" className={lineTabClass}>Todos</TabsTrigger>
            <TabsTrigger value="active" className={lineTabClass}>Activos</TabsTrigger>
            <TabsTrigger value="inactive" className={lineTabClass}>Inactivos</TabsTrigger>
          </TabsList>
          <Button ref={newButton} className="mb-2" onClick={() => edit()}><Plus aria-hidden /> Nuevo anuncio</Button>
        </div>
        <TabsContent key={filter} value={filter} className="menu-section-enter space-y-3 pt-2">
          {error && !editing ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          {visible.length ? (
            <div className="overflow-hidden rounded-xl border bg-card">
              <div className="hidden grid-cols-[minmax(0,1fr)_8rem_8rem] gap-3 border-b px-4 py-3 text-sm font-medium text-muted-foreground md:grid">
                <span>Anuncio</span><span>Vigencia</span><span>Estado</span>
              </div>
              <ul className="divide-y">
                {visible.map(item => (
                  <li key={item.id} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 md:grid-cols-[minmax(0,1fr)_8rem_8rem] ${editing?.id === item.id ? "bg-primary/8" : ""}`}>
                    <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
                      <AnnouncementThumbnail announcement={item} />
                      <div className="min-w-0 flex-1">
                        <h2 className="break-words font-semibold">{item.title.trim() || "Anuncio de la carta"}</h2>
                        {item.description.trim() ? <p className="mt-1 line-clamp-2 break-words text-sm text-muted-foreground">{item.description}</p> : null}
                      </div>
                    </div>
                    <p className="flex items-center gap-2 text-xs text-muted-foreground sm:text-sm">
                      <CalendarDays className="size-4 shrink-0" aria-hidden />{formatValidity(item)}
                    </p>
                    <div className="flex items-center justify-between gap-1">
                      <Switch label={`Activar ${item.title.trim() || "anuncio"}`} checked={item.enabled} onCheckedChange={enabled => save({ ...item, enabled })} />
                      <Button variant="outline" size="icon-sm" aria-label={`Editar ${item.title.trim() || "anuncio"}`} onClick={() => edit(item)}><Pencil aria-hidden /></Button>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Más acciones de ${item.title.trim() || "anuncio"}`}><Ellipsis aria-hidden /></Button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => { rememberFocus(); setPreview(item) }}><Eye aria-hidden /> Vista previa</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => { rememberFocus(); setRemoving(item) }}><Trash2 aria-hidden /> Eliminar anuncio</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                  </div>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Empty className="border bg-card">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Megaphone aria-hidden /></EmptyMedia>
                <EmptyTitle>{announcements.length ? "No hay anuncios para mostrar" : "Aún no hay anuncios"}</EmptyTitle>
                <EmptyDescription>
                  {announcements.length ? "Prueba con otro filtro para ver tus anuncios." : "Crea un anuncio para mostrar una promoción o un mensaje en tu menú."}
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </TabsContent>
      </Tabs>
      <Sheet open={Boolean(editing)} onOpenChange={open => { if (!open) { setEditing(undefined); setError("") } }}>
        <SheetContent className="koda-admin-light w-full gap-0 sm:max-w-[29rem] motion-reduce:animate-none" onCloseAutoFocus={restoreFocus}>
          {editing ? <>
            <SheetHeader className="border-b p-5 pr-12">
              <SheetTitle className="text-xl">{announcements.some(item => item.id === editing.id) ? "Editar anuncio" : "Nuevo anuncio"}</SheetTitle>
              <SheetDescription className="sr-only">Configura el anuncio que aparece al abrir la carta.</SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
              <div className="relative grid aspect-[2/1] place-items-center overflow-hidden rounded-xl border bg-muted/50">
                {editing.photo ? <Image src={editing.photo} alt="Imagen del anuncio" fill sizes="(max-width: 640px) 90vw, 420px" unoptimized className="object-cover" /> : null}
                <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async event => {
                  const file = event.currentTarget.files?.[0]
                  const id = editing.id
                  event.currentTarget.value = ""
                  if (!file) return
                  setPhotoBusy(true)
                  setError("")
                  try {
                    const photo = await resizePhoto(file)
                    setEditing(current => current?.id === id ? { ...current, photo } : current)
                  } catch (cause) {
                    setError(cause instanceof Error ? cause.message : "No se pudo cargar la imagen.")
                  } finally {
                    setPhotoBusy(false)
                  }
                }} />
                <div className={editing.photo ? "absolute top-3 right-3 flex gap-2" : "flex items-center gap-2"}>
                  <Button variant="outline" size={editing.photo ? "icon-sm" : "sm"} aria-label={editing.photo ? "Cambiar imagen" : "Subir imagen"}
                    disabled={photoBusy} onClick={() => imageInput.current?.click()}><ImageIcon aria-hidden />{!editing.photo ? "Subir imagen" : null}</Button>
                  {editing.photo ? <Button variant="outline" size="icon-sm" aria-label="Quitar imagen" disabled={photoBusy}
                    onClick={() => setEditing({ ...editing, photo: null })}><Trash2 aria-hidden /></Button> : null}
                </div>
              </div>
              {photoBusy ? <p role="status" className="text-sm text-muted-foreground">Preparando imagen…</p> : null}
              <MenuField label="Título (opcional)">
                {id => <Input id={id} maxLength={80} value={editing.title} onChange={event => setEditing({ ...editing, title: event.currentTarget.value })} />}
              </MenuField>
              <MenuField label="Descripción (opcional)">
                {id => <Textarea id={id} maxLength={240} value={editing.description} onChange={event => setEditing({ ...editing, description: event.currentTarget.value })} />}
              </MenuField>
              <div className="text-right text-xs text-muted-foreground">{editing.description.length} / 240</div>
              <div className="grid grid-cols-2 gap-3">
                <MenuField label="Precio promocional (opcional)">
                  {id => <Input id={id} type="number" min={0} max={999999} step="0.01" value={editing.price ?? ""}
                    onChange={event => setEditing({ ...editing, price: event.currentTarget.value === "" ? undefined : event.currentTarget.valueAsNumber })} />}
                </MenuField>
                <MenuField label="Precio anterior (opcional)">
                  {id => <Input id={id} type="number" min={0} max={999999} step="0.01" value={editing.originalPrice ?? ""}
                    onChange={event => setEditing({ ...editing, originalPrice: event.currentTarget.value === "" ? undefined : event.currentTarget.valueAsNumber })} />}
                </MenuField>
              </div>
              <fieldset className="grid grid-cols-2 gap-3">
                <legend className="mb-2 text-sm font-medium">Vigencia (opcional)</legend>
                <MenuField label="Desde">
                  {id => <Input id={id} type="date" value={editing.startsOn ?? ""} onChange={event => setEditing({ ...editing, startsOn: event.currentTarget.value || undefined })} />}
                </MenuField>
                <MenuField label="Hasta">
                  {id => <Input id={id} type="date" value={editing.endsOn ?? ""} onChange={event => setEditing({ ...editing, endsOn: event.currentTarget.value || undefined })} />}
                </MenuField>
              </fieldset>
              <p className="text-xs text-muted-foreground">Las fechas incluyen el día de inicio y el de fin. Se usa la hora de Ciudad de México.</p>
              <MenuField label="Enlace HTTPS (opcional)">
                {id => <Input id={id} type="url" maxLength={500} placeholder="https://" value={editing.link} onChange={event => setEditing({ ...editing, link: event.currentTarget.value })} />}
              </MenuField>
              <div className="flex items-center justify-between gap-3 border-t pt-4">
                <p className="text-sm font-medium">Mostrar en el menú</p>
                <Switch label="Mostrar en el menú" checked={editing.enabled} onCheckedChange={enabled => setEditing({ ...editing, enabled })} />
              </div>
              {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
            </div>
            <SheetFooter className="flex-row justify-between border-t p-5">
              <SheetClose asChild><Button variant="outline">Cancelar</Button></SheetClose>
              <Button disabled={photoBusy} onClick={() => { if (save({ ...editing, link: editing.link.trim() })) setEditing(undefined) }}>Guardar cambios</Button>
            </SheetFooter>
          </> : null}
        </SheetContent>
      </Sheet>
      {preview ? <AnnouncementDialog announcement={preview} open onOpenChange={open => { if (!open) setPreview(undefined) }} /> : null}
      <Dialog open={Boolean(removing)} onOpenChange={open => { if (!open) setRemoving(undefined) }}>
        <DialogContent onCloseAutoFocus={restoreFocus}>
          <DialogHeader><DialogTitle>¿Eliminar anuncio?</DialogTitle><DialogDescription>Se quitará el anuncio del borrador.</DialogDescription></DialogHeader>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancelar</Button></DialogClose>
            <Button variant="destructive" onClick={() => {
              onChange(announcements.filter(item => item.id !== removing?.id))
              setRemoving(undefined)
            }}>Eliminar anuncio</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  )
}

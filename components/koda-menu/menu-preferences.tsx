"use client"

import { BookOpen, Monitor, PanelsLeftRight, Rows3, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { MenuAnnouncement, MenuCoverPatch, MenuDraft, PublishedMenu } from "@/lib/koda-menu/model"
import { AnnouncementThumbnail } from "./menu-announcement"
import { MenuCoverEditor } from "./menu-cover-editor"
import { MenuField } from "./menu-fields"
import { MenuCover, MenuView } from "./menu-view"
import { useState } from "react"

export function MenuAnnouncementPreference({ checked, onChange, onManage, summary, announcement }: {
  checked: boolean
  onChange: (checked: boolean) => void
  onManage: () => void
  summary?: boolean
  announcement?: MenuAnnouncement
}) {
  return (
    <Card className="shadow-none">
      <CardHeader><CardTitle>{summary ? "Anuncios en el menú" : "Anuncios"}</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-sm font-medium">Mostrar anuncios</p>
            <p className="text-sm text-muted-foreground">El anuncio activo aparece al abrir la carta.</p>
          </div>
          <Switch label="Mostrar anuncios" checked={checked} onCheckedChange={onChange} />
        </div>
        {summary ? (
          <div className="flex items-center gap-3 border-t pt-4">
            {announcement ? <><AnnouncementThumbnail announcement={announcement} />
              <div className="min-w-0">
                <p className="break-words text-sm font-medium">{announcement.title.trim() || "Anuncio de la carta"}</p>
                {!checked ? <p className="text-xs text-muted-foreground">Oculto por la configuración del menú</p> : null}
              </div></> : <p className="text-sm text-muted-foreground">Sin anuncio activo</p>}
          </div>
        ) : null}
        <Button variant="link" className="h-auto p-0" onClick={onManage}>Gestionar anuncios</Button>
      </CardContent>
    </Card>
  )
}

export function MenuAppearance({ draft, preview, update, brandColor, onSaveCover }: {
  draft: MenuDraft
  preview?: PublishedMenu
  update: (patch: Partial<MenuDraft>) => void
  brandColor: string
  onSaveCover: (patch: MenuCoverPatch) => void
}) {
  const [device, setDevice] = useState("mobile")
  const [coverChanges, setCoverChanges] = useState<MenuCoverPatch>({})
  const [galleryBusy, setGalleryBusy] = useState(false)
  const [logoBusy, setLogoBusy] = useState(false)
  const coverDraft = { ...draft, ...coverChanges }

  function saveCover() {
    onSaveCover(coverChanges)
    setCoverChanges({})
  }

  return (
    <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(16rem,2fr)_minmax(0,3fr)]">
      <div className="min-w-0 space-y-4">
        <Card className="shadow-none">
          <CardHeader><CardTitle>Visualización del PDF</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <MenuField label="Formato del PDF">
              {id => <Select value={draft.format} onValueChange={format => {
                if (format === "continuous" || format === "horizontal" || format === "book") update({ format })
              }}>
                <SelectTrigger id={id} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="continuous"><Rows3 aria-hidden /> Vertical</SelectItem>
                  <SelectItem value="horizontal"><PanelsLeftRight aria-hidden /> Horizontal</SelectItem>
                  <SelectItem value="book"><BookOpen aria-hidden /> Libro</SelectItem>
                </SelectContent>
              </Select>}
            </MenuField>
            <MenuField label={`Tamaño de la carta · ${draft.pageWidth ?? 100}%`}>
              {id => <input id={id} type="range" min={60} max={100} step={5} value={draft.pageWidth ?? 100} className="w-full accent-primary"
                onChange={event => update({ pageWidth: event.currentTarget.valueAsNumber })} />}
            </MenuField>
            {draft.format !== "book" && draft.format !== "digital" ? (
              <>
                <MenuField label={`Separación entre páginas · ${draft.gap} px`}>
                  {id => <input id={id} type="range" min={0} max={48} step={4} value={draft.gap} className="w-full accent-primary"
                    onChange={event => update({ gap: event.currentTarget.valueAsNumber })} />}
                </MenuField>
                <MenuField label={`Redondeo de página · ${draft.pageRadius ?? 4} px`}>
                  {id => <input id={id} type="range" min={0} max={24} value={draft.pageRadius ?? 4} className="w-full accent-primary"
                    onChange={event => update({ pageRadius: event.currentTarget.valueAsNumber })} />}
                </MenuField>
              </>
            ) : null}
            {draft.format === "horizontal" || draft.format === "book" ? (
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-medium">Botones para cambiar de página</p>
                  <p className="text-sm text-muted-foreground">Sin ellos, la página se cambia al deslizar. El número de página sigue visible.</p>
                </div>
                <Switch label="Botones para cambiar de página" checked={draft.pageButtons ?? true} onCheckedChange={pageButtons => update({ pageButtons })} />
              </div>
            ) : null}
          </CardContent>
        </Card>
        <MenuCoverEditor draft={coverDraft} brandColor={brandColor}
          onChange={patch => setCoverChanges(current => ({ ...current, ...patch }))}
          onGalleryBusy={setGalleryBusy} onLogoBusy={setLogoBusy} />
        <Button onClick={saveCover} disabled={galleryBusy || logoBusy || Object.keys(coverChanges).length === 0}>Guardar cambios</Button>
      </div>
      <Card className="min-w-0 gap-4 bg-muted/30 shadow-none lg:sticky lg:top-24">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Vista previa</CardTitle>
          <Tabs value={device} onValueChange={setDevice}>
            <TabsList aria-label="Dispositivo de vista previa">
              <TabsTrigger value="mobile"><Smartphone aria-hidden /> Móvil</TabsTrigger>
              <TabsTrigger value="desktop"><Monitor aria-hidden /> Escritorio</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="min-w-0 overflow-auto px-3 sm:px-5 lg:max-h-[calc(100dvh-13rem)]">
          <div className={device === "mobile" ? "mx-auto max-w-[390px]" : "w-full min-w-[640px]"}>
            {preview ? <MenuView menu={{ ...preview, ...coverChanges }} /> : (
              <div className="@container overflow-hidden rounded-xl border bg-background">
                <MenuCover menu={coverDraft} compact />
                <p className="border-t p-4 text-center text-sm text-muted-foreground">Sube un PDF para ver la carta.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

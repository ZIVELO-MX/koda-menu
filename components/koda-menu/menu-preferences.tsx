"use client"

import { Monitor, Smartphone } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { MenuAnnouncement, MenuDraft, PublishedMenu } from "@/lib/koda-menu/model"
import { AnnouncementThumbnail } from "./menu-announcement"
import { MenuDesign } from "./menu-editor"
import { MenuField } from "./menu-fields"
import { MenuView } from "./menu-view"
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

export function MenuAppearance({ draft, preview, update, brandColor }: {
  draft: MenuDraft
  preview?: PublishedMenu
  update: (patch: Partial<MenuDraft>) => void
  brandColor: string
}) {
  const [device, setDevice] = useState("mobile")

  return (
    <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(19rem,2fr)_minmax(0,3fr)]">
      <MenuDesign draft={draft} update={update} brandColor={brandColor} controls={(
        <Card className="shadow-none">
          <CardHeader><CardTitle>Visualización del PDF</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <Tabs value={draft.format} onValueChange={format => { if (format === "continuous" || format === "horizontal" || format === "book") update({ format }) }}>
              <TabsList aria-label="Formato del PDF" className="w-full">
                <TabsTrigger value="continuous">Vertical</TabsTrigger>
                <TabsTrigger value="horizontal">Horizontal</TabsTrigger>
                <TabsTrigger value="book">Libro</TabsTrigger>
              </TabsList>
            </Tabs>
            {draft.format === "continuous" ? <MenuField label={`Separación entre páginas · ${draft.gap} px`}>
              {id => <input id={id} type="range" min={0} max={48} step={4} value={draft.gap} className="w-full accent-primary"
                onChange={event => update({ gap: event.currentTarget.valueAsNumber })} />}
            </MenuField> : null}
          </CardContent>
        </Card>
      )} />
      <Card className="min-w-0 gap-4 bg-muted/30 shadow-none">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Vista previa</CardTitle>
          <Tabs value={device} onValueChange={setDevice}>
            <TabsList aria-label="Dispositivo de vista previa">
              <TabsTrigger value="mobile"><Smartphone aria-hidden /> Móvil</TabsTrigger>
              <TabsTrigger value="desktop"><Monitor aria-hidden /> Escritorio</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>
        <CardContent className="min-w-0 overflow-x-auto px-3 sm:px-5">
          {preview ? <div className={device === "mobile" ? "mx-auto max-w-[390px]" : "w-full min-w-[640px]"}>
            <MenuView menu={preview} />
          </div> : <p className="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Sube un PDF para ver la carta.</p>}
        </CardContent>
      </Card>
    </div>
  )
}

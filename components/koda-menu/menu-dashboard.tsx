"use client"

import { ArrowUp, ChevronRight, Copy, Eye, FileText, Globe, Megaphone, QrCode, Users } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import type { MenuAnnouncement, MenuDraft } from "@/lib/koda-menu/model"
import { AnnouncementThumbnail } from "./menu-announcement"
import { MenuPdfSummary } from "./menu-pdf-content"

const metrics = [
  { label: "Visitas al menú", value: 128, change: "+12%", icon: Eye },
  { label: "Escaneos de QR", value: 64, change: "+18%", icon: QrCode },
  { label: "Clientes nuevos", value: 9, change: "+12%", icon: Users },
]

const positiveBadge = "border-transparent bg-emerald-100 text-emerald-800"

export function MenuDashboard({ pdf, announcement, showAnnouncements, onToggleAnnouncements, onManageAnnouncements,
  onEditContent, publication, onPublication, onCopy }: {
  pdf: MenuDraft["pdf"]
  announcement?: MenuAnnouncement
  showAnnouncements: boolean
  onToggleAnnouncements: (checked: boolean) => void
  onManageAnnouncements: () => void
  onEditContent: () => void
  publication: { label: string; description: string; href?: string; online: boolean }
  onPublication: () => void
  onCopy: (href: string) => void
}) {
  const href = publication.href
  return (
    <div className="space-y-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="gap-4 py-5 shadow-none">
          <CardHeader className="flex flex-wrap items-center gap-2">
            <CardTitle className="flex items-center gap-2"><FileText className="size-5" aria-hidden /> Carta en PDF</CardTitle>
            {pdf ? <Badge className={positiveBadge}>Cargada</Badge> : null}
          </CardHeader>
          <CardContent>
            {pdf ? <MenuPdfSummary key={pdf.data} pdf={pdf} /> : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">Aún no has cargado la carta.</p>
                <Button variant="outline" onClick={onEditContent}>Subir PDF</Button>
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="gap-4 py-5 shadow-none">
          <CardHeader className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="flex items-center gap-2"><Megaphone className="size-5" aria-hidden /> Anuncios</CardTitle>
            <Switch label="Mostrar anuncios" checked={showAnnouncements} onCheckedChange={onToggleAnnouncements} />
          </CardHeader>
          <CardContent>
            <button type="button" onClick={onManageAnnouncements}
              className="flex w-full items-center gap-3 rounded-lg border p-3 text-left hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
              {announcement ? <AnnouncementThumbnail announcement={announcement} /> : null}
              <span className="min-w-0 flex-1 space-y-1">
                <span className="block break-words text-sm font-medium">{announcement?.title.trim() || (announcement ? "Anuncio de la carta" : "Gestionar anuncios")}</span>
                <span className="block text-xs text-muted-foreground">{announcement ? (showAnnouncements ? "Activo" : "Oculto en la carta") : "Sin anuncio activo"}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </CardContent>
        </Card>
      </div>
      <section aria-labelledby="dashboard-metrics" className="space-y-2.5">
        <h2 id="dashboard-metrics" className="text-sm font-medium text-muted-foreground">Métricas de ejemplo</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {metrics.map(({ label, value, change, icon: Icon }) => (
            <Card key={label} className="gap-3 py-5 shadow-none">
              <CardHeader className="flex items-center gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><Icon className="size-4" aria-hidden /></span>
                <CardTitle className="text-sm font-medium">{label}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-4xl font-semibold tracking-tight tabular-nums">{value}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={positiveBadge}><ArrowUp aria-hidden /> {change}</Badge>
                  <span className="text-xs text-muted-foreground">vs. 7 días anteriores</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
      <Card className="py-5 shadow-none">
        <CardContent className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 size-5 shrink-0" aria-hidden />
            <div className="space-y-1">
              <CardTitle>Estado de publicación</CardTitle>
              <p className="text-sm text-muted-foreground">{publication.description}</p>
            </div>
          </div>
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <Badge className={publication.online ? positiveBadge : undefined} variant={publication.online ? "default" : "secondary"}>{publication.label}</Badge>
            {href ? (
              <div className="flex min-w-0 items-center gap-2 rounded-lg border py-1 pr-1 pl-3">
                <a href={href} target="_blank" rel="noreferrer" className="truncate text-sm font-medium hover:underline">
                  {href.split("#")[0].replace(/^https?:\/\//, "")}
                </a>
                <Button variant="ghost" size="icon-sm" aria-label="Copiar enlace de la carta" onClick={() => onCopy(href)}><Copy aria-hidden /></Button>
              </div>
            ) : <Button variant="outline" onClick={onPublication}>Ir a Publicación</Button>}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

"use client"

import type { ReactNode } from "react"
import { Grid2X2, ImageIcon, Images, Palette, Shapes, Type, type LucideIcon } from "lucide-react"
import { BrandColorField } from "@/components/ui/brand-color-field"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "@/lib/utils"
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { getCoverVisibility, type MenuCoverPatch, type MenuDraft } from "@/lib/koda-menu/model"
import { MenuCoverPattern } from "./menu-cover-pattern"
import { MenuCoverLogo } from "./menu-cover-logo"
import { coverLogoCorners, type CoverLogoShape } from "./menu-cover-shape"
import { MenuCoverImages } from "./menu-cover-images"
import { MenuField } from "./menu-fields"
import { IconPicker } from "./menu-icon-picker"

const markTabClass = "text-muted-foreground transition-[color,background-color,box-shadow] motion-reduce:transition-none data-[state=active]:bg-primary data-[state=active]:text-white"

const logoShapes = [
  { value: "square", label: "Cuadrado" },
  { value: "rounded", label: "Redondeado" },
  { value: "circle", label: "Circular" },
] as const

function CoverModule({ icon: Icon, title, description, enabled, onToggle, children }: {
  icon: LucideIcon
  title: string
  description: string
  enabled: boolean
  onToggle: (enabled: boolean) => void
  children: ReactNode
}) {
  return (
    <section className="rounded-xl border bg-background/60 px-3.5 py-3">
      <div className="flex items-center gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" aria-hidden /></span>
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-medium">{title}</h3>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
        <Switch label={title} checked={enabled} onCheckedChange={onToggle} />
      </div>
      <div inert={!enabled} aria-hidden={!enabled}
        className={`grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none ${enabled ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
        <div className="min-h-0 overflow-hidden">
          <div className="space-y-3 pt-4 pb-1">{children}</div>
        </div>
      </div>
    </section>
  )
}

export function MenuCoverEditor({ draft, brandColor, onChange, onGalleryBusy, onLogoBusy }: {
  draft: MenuDraft
  brandColor: string
  onChange: (patch: MenuCoverPatch) => void
  onGalleryBusy: (busy: boolean) => void
  onLogoBusy: (busy: boolean) => void
}) {
  const visibility = getCoverVisibility(draft)
  const coverMarkMode = draft.coverMarkMode ?? (visibility.icon && !visibility.logo ? "icon" : draft.logoUrl ? "logo" : draft.coverMark && getCardIcon(draft.coverMark) ? "icon" : "logo")
  const showMark = visibility.logo || visibility.icon
  const patternLogo = coverMarkMode === "logo" ? draft.logoUrl : undefined
  const patternIcon = coverMarkMode === "icon" ? getCardIcon(draft.coverMark)?.Icon : undefined

  function selectMark(mode: "logo" | "icon", enabled: boolean) {
    onChange({ coverMarkMode: mode, coverVisibility: { ...visibility, logo: enabled && mode === "logo", icon: enabled && mode === "icon" } })
  }
  function toggle(key: keyof typeof visibility, enabled: boolean) {
    onChange({ coverVisibility: { ...visibility, [key]: enabled } })
  }

  return (
    <Card className="gap-4 shadow-none">
      <CardHeader><CardTitle>Configuración de portada</CardTitle></CardHeader>
      <CardContent className="space-y-2.5">
        <CoverModule icon={Type} title="Texto de portada" description="Describe tu negocio debajo del nombre."
          enabled={visibility.intro} onToggle={enabled => toggle("intro", enabled)}>
          <MenuField label="Descripción del establecimiento">
            {id => <Textarea id={id} maxLength={200} value={draft.intro}
              onChange={event => onChange({ intro: event.currentTarget.value })} />}
          </MenuField>
        </CoverModule>
        <CoverModule icon={Palette} title="Color de la carta" description="Define el color de acento."
          enabled={visibility.color} onToggle={enabled => toggle("color", enabled)}>
          <BrandColorField label="Acento" value={draft.accent} useCoverPalette
            brandPreset={/^#[0-9a-f]{6}$/i.test(brandColor) ? {
              name: draft.name.trim() ? `Color de ${draft.name.trim()}` : "Color de marca",
              color: brandColor,
              selected: draft.colorMode !== "custom" && draft.accent.toLowerCase() === brandColor.toLowerCase(),
              onSelect: () => onChange({ colorMode: "brand", accent: brandColor }),
            } : undefined}
            onChange={accent => onChange({ colorMode: "custom", accent })} />
        </CoverModule>
        <CoverModule icon={Images} title="Carrusel de portada" description="Muestra hasta cinco fotos en la carta."
          enabled={visibility.gallery} onToggle={enabled => toggle("gallery", enabled)}>
          <MenuCoverImages images={draft.gallery} onChange={gallery => onChange({ gallery })} onBusyChange={onGalleryBusy} />
        </CoverModule>
        <CoverModule icon={ImageIcon} title="Logo o icono" description="Elige qué mostrar junto al nombre del negocio."
          enabled={showMark} onToggle={enabled => selectMark(coverMarkMode, enabled)}>
          <Tabs value={coverMarkMode} onValueChange={mode => {
            if (mode === "logo" || mode === "icon") selectMark(mode, true)
          }}>
            <TabsList aria-label="Logo o icono" className="w-full">
              <TabsTrigger value="logo" className={markTabClass}><ImageIcon aria-hidden /> Logo</TabsTrigger>
              <TabsTrigger value="icon" className={markTabClass}><Shapes aria-hidden /> Icono</TabsTrigger>
            </TabsList>
            <TabsContent value="logo" className="menu-section-enter space-y-3 pt-1">
              <MenuCoverLogo src={draft.logoUrl} shape={draft.coverMarkShape ?? "square"}
                onChange={logoUrl => onChange({ logoUrl })} onBusyChange={onLogoBusy} />
              <RadioGroup value={draft.coverMarkShape === "rectangle" ? "rounded" : draft.coverMarkShape ?? "square"}
                aria-label="Forma del logo" className="grid grid-cols-3 gap-1.5"
                onValueChange={(coverMarkShape: CoverLogoShape) => onChange({ coverMarkShape })}>
                {logoShapes.map(({ value, label }) => (
                  <RadioGroupItem key={value} value={value} aria-label={label}
                    className="flex aspect-auto h-auto min-h-12 w-full items-center justify-center flex-col gap-1 rounded-lg px-1 py-1.5 text-xs shadow-none data-[state=checked]:border-primary data-[state=checked]:bg-primary/10 data-[state=checked]:text-foreground">
                    <span aria-hidden className={cn("size-4 border border-current", coverLogoCorners[value])} />
                    {label}
                  </RadioGroupItem>
                ))}
              </RadioGroup>
            </TabsContent>
            <TabsContent value="icon" className="menu-section-enter pt-1">
              <IconPicker value={getCardIcon(draft.coverMark)?.name ?? null}
                onChange={name => onChange({ coverMark: getCardIcon(name)?.name ?? "none" })} />
            </TabsContent>
          </Tabs>
        </CoverModule>
        <CoverModule icon={Grid2X2} title="Fondo" description="Repite el logo o icono detrás de las páginas."
          enabled={draft.coverPattern ?? false}
          onToggle={coverPattern => onChange({ coverPattern, coverMarkMode })}>
          {draft.coverPattern ? (
            <figure className="space-y-2 rounded-xl border bg-card p-1.5">
              <div className="relative isolate grid h-16 place-items-center overflow-hidden rounded-lg bg-muted"
                style={{ backgroundColor: patternLogo || patternIcon ? (visibility.color ? draft.accent : "var(--muted-foreground)") : undefined }}>
                <MenuCoverPattern logo={patternLogo} icon={patternIcon} accent="#fff" thumbnail />
                {!patternLogo && !patternIcon ? <Grid2X2 className="size-5 text-muted-foreground" aria-hidden /> : null}
              </div>
              <figcaption className="px-1 pb-0.5 text-xs font-medium">
                {patternLogo ? "Patrón del logo" : patternIcon ? "Patrón del icono" : "Sube un logo o elige un icono para ver el patrón."}
              </figcaption>
            </figure>
          ) : null}
        </CoverModule>
      </CardContent>
    </Card>
  )
}

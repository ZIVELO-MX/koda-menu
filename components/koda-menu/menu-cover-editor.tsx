"use client"

import { ArrowLeftRight, Grid2X2, ImageIcon, Images, Palette, Type } from "lucide-react"
import { BrandColorField } from "@/components/ui/brand-color-field"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { getCoverVisibility, type MenuCoverPatch, type MenuDraft } from "@/lib/koda-menu/model"
import { MenuCoverPattern } from "./menu-cover-pattern"
import { MenuCoverImages } from "./menu-cover-images"
import { MenuField, MenuOptionalSection } from "./menu-fields"
import { resolveCoverIconShape } from "./menu-cover-shape"
import { MenuLogoIconPicker } from "./menu-logo-icon-picker"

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
        <MenuOptionalSection icon={Type} title="Texto de portada" description="Describe tu negocio debajo del nombre."
          enabled={visibility.intro} onToggle={enabled => toggle("intro", enabled)}>
          <MenuField label="Descripción del establecimiento">
            {id => <Textarea id={id} maxLength={200} placeholder="Ej. Café y pan recién horneado" value={draft.intro}
              onChange={event => onChange({ intro: event.currentTarget.value })} />}
          </MenuField>
        </MenuOptionalSection>
        <MenuOptionalSection icon={Palette} title="Color de la carta" description="Define el color de acento."
          enabled={visibility.color} onToggle={enabled => toggle("color", enabled)}>
          <BrandColorField label="Acento" value={draft.accent} useCoverPalette
            brandPreset={/^#[0-9a-f]{6}$/i.test(brandColor) ? {
              name: draft.name.trim() ? `Color de ${draft.name.trim()}` : "Color de marca",
              color: brandColor,
              selected: draft.colorMode !== "custom" && draft.accent.toLowerCase() === brandColor.toLowerCase(),
              onSelect: () => onChange({ colorMode: "brand", accent: brandColor }),
            } : undefined}
            onChange={accent => onChange({ colorMode: "custom", accent })} />
        </MenuOptionalSection>
        <MenuOptionalSection icon={Images} title="Carrusel de portada" description="Agrega hasta cinco fotos JPG, PNG o WebP. La primera aparece al abrir la carta."
          enabled={visibility.gallery} onToggle={enabled => toggle("gallery", enabled)}>
          <MenuCoverImages images={draft.gallery} onChange={gallery => onChange({ gallery })} onBusyChange={onGalleryBusy} />
        </MenuOptionalSection>
        <MenuOptionalSection icon={ImageIcon} title="Logo o icono" description="Elige qué mostrar junto al nombre del negocio."
          enabled={showMark} onToggle={enabled => selectMark(coverMarkMode, enabled)}>
          <MenuLogoIconPicker mode={coverMarkMode} onModeChange={mode => selectMark(mode, true)}
            logo={draft.logoUrl} logoShape={draft.coverMarkShape}
            onLogoChange={logoUrl => onChange({ logoUrl })} onLogoBusy={onLogoBusy}
            icon={getCardIcon(draft.coverMark)?.name ?? null}
            iconShape={resolveCoverIconShape(draft.coverIconShape)}
            onIconShapeChange={coverIconShape => onChange({ coverIconShape })}
            onIconChange={name => onChange({ coverMark: getCardIcon(name)?.name ?? "none" })}
            onLogoShapeChange={coverMarkShape => onChange({ coverMarkShape })} />
        </MenuOptionalSection>
        <MenuOptionalSection icon={Grid2X2} title="Fondo" description="Repite el logo o icono detrás de las páginas."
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
        </MenuOptionalSection>
        {draft.format === "horizontal" || draft.format === "book" ? (
          <MenuOptionalSection icon={ArrowLeftRight} title="Botones de página" description="Cambian de página en la carta."
            enabled={draft.pageButtons ?? true} onToggle={pageButtons => onChange({ pageButtons })}>{null}</MenuOptionalSection>
        ) : null}
      </CardContent>
    </Card>
  )
}

"use client"

import { useRef, useState } from "react"
import { Download, ImageIcon, Palette, QrCode, SlidersHorizontal, Square, Type } from "lucide-react"
import { BrandColorField } from "@/components/ui/brand-color-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { menuSlug, type MenuBusiness } from "@/lib/koda-menu/model"
import { cn } from "@/lib/utils"
import { MenuField, MenuOptionalSection, MenuSettingsDisclosure } from "./menu-fields"
import type { CoverLogoShape, MarkShape } from "./menu-cover-shape"
import { IconPicker } from "./menu-icon-picker"
import { MenuQrMarkPicker, useMenuQrMark } from "./menu-qr-mark"
import { MenuQrArtwork, defaultQrOrder, qrFormats, type QrElement, type QrFormat, type QrSpacingMode, type QrTitle } from "./menu-qr-artwork"
import type { QrFileFormat } from "./menu-qr-export"
import { MenuQrPatternPicker } from "./menu-qr-pattern-picker"

import { MenuQrElementOrder, type QrDropTarget } from "./menu-qr-element-order"

export function MenuQrSection({ business, iconName, markMode, logoShape, iconShape, href, onPublication }: {
  business: MenuBusiness
  iconName?: string
  markMode?: "logo" | "icon"
  logoShape?: CoverLogoShape
  iconShape?: MarkShape
  href?: string
  onPublication: () => void
}) {
  const [format, setFormat] = useState<QrFormat>("vertical")
  const [pattern, setPattern] = useState("cafeteria")
  const [patternIconName, setPatternIconName] = useState<string | null>(null)
  const [customColor, setCustomColor] = useState<string>()
  const [primary, setPrimary] = useState<Partial<Record<QrFormat, string>>>({})
  const [secondary, setSecondary] = useState("")
  const [showPrimary, setShowPrimary] = useState(true)
  const [showSecondary, setShowSecondary] = useState(false)
  const [showTitle, setShowTitle] = useState(true)
  const [orders, setOrders] = useState<Partial<Record<QrFormat, QrElement[]>>>({})
  const [spacingOpen, setSpacingOpen] = useState(true)
  const [backgroundOpen, setBackgroundOpen] = useState(false)
  const [spacing, setSpacing] = useState(16)
  const [spacingMode, setSpacingMode] = useState<QrSpacingMode>("inside")
  const [qrOptionsOpen, setQrOptionsOpen] = useState(false)
  const [plate, setPlate] = useState(true)
  const centerMark = useMenuQrMark(business.logoUrl, iconName, undefined, undefined, iconShape)
  const titleMark = useMenuQrMark(business.logoUrl, iconName, markMode, logoShape, iconShape)
  const logoBusy = centerMark.busy || titleMark.busy
  const [file, setFile] = useState<QrFileFormat>("png")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const previewRef = useRef<HTMLDivElement>(null)
  const color = customColor ?? business.brandColor
  const url = href && typeof window !== "undefined" ? new URL(href, window.location.origin).href : ""
  const bytes = new TextEncoder().encode(url).length
  // Byte-mode capacity of the largest QR at level L.
  const available = bytes > 0 && bytes <= 2953
  // At level H, 58 bytes fit in version 6, before central alignment markers are introduced.
  const BusinessIcon = getCardIcon(iconName)?.Icon
  const PatternIcon = getCardIcon(patternIconName)?.Icon
  const canShowMark = available && bytes <= 58
  const titleName = business.name.trim()
  const title: QrTitle | undefined = showTitle && titleName ? {
    name: titleName,
    logo: titleMark.activeLogo,
    icon: titleMark.activeIcon,
    shape: titleMark.mode === "logo" ? titleMark.logoShape : titleMark.iconShape,
  } : undefined
  const layout = qrFormats[format]
  const raw = format === "raw"
  const level = bytes <= 58 ? "H" : bytes <= 1800 ? "M" : "L"
  const order = orders[format] ?? defaultQrOrder(format)
  function moveElement(item: QrElement, target: QrDropTarget) {
    setOrders(current => {
      const next = (current[format] ?? defaultQrOrder(format)).filter(element => element !== item)
      next.splice(next.indexOf(target.item) + Number(target.after), 0, item)
      return { ...current, [format]: next }
    })
  }

  async function download() {
    const artwork = previewRef.current?.querySelector("svg")
    if (!artwork || !available || busy || logoBusy) return
    setError("")
    setBusy(true)
    try {
      const { exportMenuQr } = await import("./menu-qr-export")
      await exportMenuQr(artwork, file, `${menuSlug(business.name) || "menu"}-qr-${format}`, layout.mm)
    } catch {
      setError("No se pudo descargar el QR. Intenta de nuevo.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <Card className="py-4 shadow-none">
        <CardContent>
          <fieldset className="min-w-0" disabled={busy}>
            <legend className="mb-2 text-sm font-medium">Formato de la pieza</legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {(Object.entries(qrFormats) as [QrFormat, typeof layout][]).map(([value, { label, icon: Icon }]) => (
                <label key={value} className="relative min-w-0 cursor-pointer">
                  <input className="peer sr-only" type="radio" name="menu-qr-format" value={value} checked={format === value}
                    onChange={() => { setFormat(value); setError("") }} />
                  <span className="flex h-full flex-col items-center justify-center gap-1.5 rounded-lg border bg-card px-2 py-2.5 text-center text-xs font-medium transition-colors motion-reduce:transition-none hover:bg-muted peer-checked:border-primary peer-checked:bg-primary/10 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
                    <Icon className="size-5" aria-hidden />{label}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </CardContent>
      </Card>
      <div className="grid gap-4 md:grid-cols-[minmax(0,1.14fr)_minmax(0,1fr)] md:items-start">
        <Card className="py-5 shadow-none">
          <CardContent>
            {raw ? <p className="text-sm text-muted-foreground">Exporta únicamente el código con su margen blanco de lectura.</p> : (
              <fieldset className="grid min-w-0 gap-4" disabled={busy}>
                <MenuSettingsDisclosure icon={SlidersHorizontal} title="Separación de la pieza" expanded={spacingOpen} onToggle={setSpacingOpen}>
                  <div className="grid grid-cols-2 gap-2">
                    {([{ value: "inside", label: "Interna" }, { value: "outside", label: "Interna y bordes" }] as const)
                      .map(({ value, label }) => (
                        <Button key={value} type="button" variant={spacingMode === value ? "secondary" : "outline"}
                          aria-pressed={spacingMode === value} onClick={() => setSpacingMode(value)}>{label}</Button>
                      ))}
                  </div>
                  <MenuField label={`Separación · ${spacing} px`}>
                    {id => <input id={id} type="range" min={4} max={20} step={2} value={spacing} className="w-full accent-primary"
                      onChange={event => setSpacing(event.currentTarget.valueAsNumber)} />}
                  </MenuField>
                </MenuSettingsDisclosure>
                <MenuSettingsDisclosure icon={Palette} title="Fondo" expanded={backgroundOpen} onToggle={setBackgroundOpen}>
                  <BrandColorField label="Color del fondo" value={color} onChange={setCustomColor} useCoverPalette
                    brandPreset={{ name: "Color de marca", color: business.brandColor, selected: customColor === undefined, onSelect: () => setCustomColor(undefined) }} />
                  <MenuQrPatternPicker value={pattern} onChange={setPattern} color={color} businessIcon={BusinessIcon} customIcon={PatternIcon} />
                  {pattern === "custom" ? <div className="grid gap-2">
                    <p className="text-sm font-medium">Ícono del patrón</p>
                    <IconPicker value={patternIconName} onChange={setPatternIconName} />
                  </div> : null}
                </MenuSettingsDisclosure>
                <MenuQrElementOrder order={order} onMove={moveElement} renderElement={(item, grip) => {
                  if (item === "title") return (
                    <MenuOptionalSection icon={Type} title="Título del negocio" enabled={showTitle} headerAction={grip} onToggle={setShowTitle}>
                      <MenuOptionalSection icon={ImageIcon} title="Logo o ícono junto al nombre"
                        enabled={titleMark.enabled} onToggle={titleMark.setEnabled}>
                        <MenuQrMarkPicker mark={titleMark} />
                      </MenuOptionalSection>
                    </MenuOptionalSection>
                  )
                  if (item === "primary") return (
                    <MenuOptionalSection icon={Type} title="Mensaje principal" enabled={showPrimary} headerAction={grip} onToggle={setShowPrimary}>
                      <Input aria-label="Texto del mensaje principal" placeholder={layout.message} maxLength={64} value={primary[format] ?? layout.message}
                        onChange={event => setPrimary({ ...primary, [format]: event.target.value })} />
                    </MenuOptionalSection>
                  )
                  if (item === "secondary") return (
                    <MenuOptionalSection icon={Type} title="Mensaje secundario" enabled={showSecondary} headerAction={grip} onToggle={setShowSecondary}>
                      <Input aria-label="Texto del mensaje secundario" placeholder="Escribe un mensaje complementario" maxLength={55} value={secondary}
                        onChange={event => setSecondary(event.target.value)} />
                    </MenuOptionalSection>
                  )
                  return (
                    <MenuSettingsDisclosure icon={QrCode} title="Código QR" expanded={qrOptionsOpen} onToggle={setQrOptionsOpen} headerAction={grip}>
                      <MenuOptionalSection icon={Square} title="Fondo blanco alrededor del QR"
                        description="Agrega un recuadro extra por fuera del código." enabled={plate} onToggle={setPlate} />
                      <fieldset disabled={!canShowMark} className="grid gap-2">
                        <MenuOptionalSection icon={ImageIcon} title="Logo o ícono en el centro"
                          enabled={canShowMark && centerMark.enabled} onToggle={centerMark.setEnabled}>
                          <MenuQrMarkPicker mark={centerMark} />
                        </MenuOptionalSection>
                        {available && !canShowMark ? <p className="text-xs text-muted-foreground">El logo y los íconos centrales requieren un enlace público corto.</p> : null}
                      </fieldset>
                    </MenuSettingsDisclosure>
                  )
                }} />
              </fieldset>
            )}
          </CardContent>
        </Card>
        <Card className="py-5 shadow-none md:sticky md:top-20">
          <CardContent className="grid gap-3">
            <figure className="grid gap-3">
              <figcaption className="flex items-center justify-between gap-2 text-sm font-medium">
                Vista previa <span className="text-right text-xs font-normal text-muted-foreground">{layout.label}</span>
              </figcaption>
              <div ref={previewRef} className="grid min-h-56 place-items-center rounded-lg border bg-muted p-4">
                {available ? (
                  <div key={format} className={cn("menu-section-enter max-w-full", format === "tent" && "max-w-34")}>
                    <MenuQrArtwork format={format} url={url} level={level} color={color} pattern={pattern}
                      businessIcon={BusinessIcon} patternIcon={PatternIcon} centerIcon={canShowMark ? centerMark.activeIcon : undefined}
                      centerLogo={canShowMark ? centerMark.activeLogo : undefined} centerLogoShape={centerMark.logoShape} centerIconShape={centerMark.iconShape} title={title}
                      primary={showPrimary ? primary[format] ?? layout.message : ""} secondary={showSecondary ? secondary : ""} plate={plate} spacing={spacing} spacingMode={spacingMode} order={order} />
                  </div>
                ) : (
                  <div className="space-y-3 text-center text-sm text-muted-foreground">
                    <p>{href ? "El enlace publicado es demasiado largo para un QR. La carta necesita un enlace público más corto."
                      : "Publica el menú para generar su código QR."}</p>
                    {!href ? <Button type="button" variant="outline" onClick={onPublication}>Ir a Publicación</Button> : null}
                  </div>
                )}
              </div>
              {available && format === "tent" ? <p className="text-xs text-muted-foreground">La línea punteada marca el doblez.</p> : null}
            </figure>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
              {error ? <p className="mr-auto text-sm text-destructive" role="alert">{error}</p> : null}
              <Select value={file} onValueChange={value => setFile(value as QrFileFormat)} disabled={busy}>
                <SelectTrigger aria-label="Tipo de archivo"><SelectValue /></SelectTrigger>
                <SelectContent className="koda-admin-light">
                  <SelectItem value="png">PNG</SelectItem>
                  <SelectItem value="svg">SVG</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
              <Button type="button" onClick={download} disabled={!available || busy || logoBusy}><Download aria-hidden />{busy ? "Preparando…" : "Descargar"}</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

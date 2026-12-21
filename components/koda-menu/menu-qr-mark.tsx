"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import type { CoverLogoShape, MarkShape } from "./menu-cover-shape"
import { MenuLogoIconPicker } from "./menu-logo-icon-picker"

// El logo es la marca del negocio. «Icono» solo elige entre los íconos de Koda;
// el de la portada (`coverIcon`) llega ya marcado para que el QR coincida.
export function useMenuQrMark(businessLogo: string | null, coverIcon?: string, shape?: CoverLogoShape, preferredIconShape?: MarkShape) {
  const initialIcon = getCardIcon(coverIcon)
  const [enabled, setEnabled] = useState(false)
  const [mode, setMode] = useState<"logo" | "icon">(businessLogo || !initialIcon ? "logo" : "icon")
  const [logoOverride, setLogoOverride] = useState<string | null>()
  const [logoShape, setLogoShape] = useState<MarkShape>(shape === "square" || shape === "circle" ? shape : "rounded")
  const [iconShape, setIconShape] = useState<MarkShape>(preferredIconShape ?? "rounded")
  const [icon, setIcon] = useState<string | null>(initialIcon?.name ?? null)
  const [busy, setBusy] = useState(false)
  const logo = logoOverride === undefined ? businessLogo : logoOverride

  return {
    enabled, setEnabled, mode, setMode, logo, logoShape, setLogoShape, icon, setIcon, iconShape, setIconShape, busy, setBusy,
    setLogoOverride, canRestoreLogo: Boolean(businessLogo && logoOverride !== undefined),
    activeLogo: enabled && mode === "logo" ? logo ?? undefined : undefined,
    activeIcon: enabled && mode === "icon" ? getCardIcon(icon)?.Icon : undefined,
  }
}

export function MenuQrMarkPicker({ mark }: { mark: ReturnType<typeof useMenuQrMark> }) {
  return (
    <MenuLogoIconPicker mode={mark.mode} onModeChange={mark.setMode} logo={mark.logo}
      onLogoChange={mark.setLogoOverride} onLogoBusy={mark.setBusy}
      logoShape={mark.logoShape} onLogoShapeChange={mark.setLogoShape}
      icon={mark.icon} onIconChange={mark.setIcon} iconShape={mark.iconShape} onIconShapeChange={mark.setIconShape}
      logoOptions={mark.canRestoreLogo ? (
        <Button type="button" variant="outline" onClick={() => mark.setLogoOverride(undefined)}>Usar el logo del negocio</Button>
      ) : null} />
  )
}

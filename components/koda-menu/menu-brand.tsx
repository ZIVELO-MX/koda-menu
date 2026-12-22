"use client"

import { useState } from "react"
import { BrandColorField } from "@/components/ui/brand-color-field"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import type { MenuBusiness } from "@/lib/koda-menu/model"
import { MenuCoverLogo } from "./menu-cover-logo"
import { MenuField } from "./menu-fields"

export function MenuBrand({ business, onBusiness }: {
  business: MenuBusiness
  onBusiness: (patch: Partial<Omit<MenuBusiness, "id">>) => void
}) {
  const [logoBusy, setLogoBusy] = useState(false)
  return (
    <Card className="max-w-2xl">
      <CardHeader><CardTitle>Datos del negocio</CardTitle><CardDescription>Aparecen en tu carta y en las piezas de tu código QR.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <MenuField label="Nombre del negocio">
          {id => <Input id={id} maxLength={80} placeholder="Ej. Café Hola Koda" value={business.name} onChange={event => onBusiness({ name: event.currentTarget.value })} />}
        </MenuField>
        <BrandColorField value={business.brandColor} onChange={brandColor => onBusiness({ brandColor })} />
        <div className="space-y-2" aria-busy={logoBusy}>
          <p className="text-sm font-medium">Logotipo del negocio</p>
          <MenuCoverLogo src={business.logoUrl} shape="rounded" onBusyChange={setLogoBusy}
            onChange={logoUrl => onBusiness({ logoUrl })} />
        </div>
      </CardContent>
    </Card>
  )
}

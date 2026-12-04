"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { resizePhoto } from "@/lib/koda-menu/files"
import type { MenuDraft } from "@/lib/koda-menu/model"
import { MenuField } from "./menu-fields"
import type { MenuProfile } from "./menu-navigation"

export function MenuSettings({ name, profile, onName, onProfile }: {
  name: string
  profile: MenuProfile
  onName: (name: MenuDraft["name"]) => void
  onProfile: (patch: Partial<MenuProfile>) => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Datos del negocio</CardTitle><CardDescription>El nombre aparece en la carta pública.</CardDescription></CardHeader>
        <CardContent>
          <MenuField label="Nombre del restaurante">
            {id => <Input id={id} maxLength={80} placeholder="Ej. Casa Maguey" value={name} onChange={event => onName(event.currentTarget.value)} />}
          </MenuField>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Perfil de administración</CardTitle><CardDescription>Estos datos se usan en el panel de Koda Menu.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          <MenuField label="Nombre de perfil">
            {id => <Input id={id} maxLength={80} placeholder="Ej. María Flores" value={profile.name} onChange={event => onProfile({ name: event.currentTarget.value })} />}
          </MenuField>
          <MenuField label="Correo electrónico">
            {id => <Input id={id} type="email" readOnly value={profile.email} />}
          </MenuField>
          <MenuField label="Foto de perfil" hint="JPG, PNG o WebP de hasta 10 MB.">
            {(id, hint) => <Input id={id} aria-describedby={hint} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={async event => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ""
              if (!file) return
              setBusy(true)
              setError("")
              try {
                onProfile({ photo: await resizePhoto(file) })
              } catch {
                setError("No se pudo preparar la foto. Revisa su formato y tamaño.")
              } finally {
                setBusy(false)
              }
            }} />}
          </MenuField>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          {profile.photo ? <Button variant="outline" disabled={busy} onClick={() => onProfile({ photo: null })}>Quitar foto</Button> : null}
        </CardContent>
      </Card>
    </div>
  )
}

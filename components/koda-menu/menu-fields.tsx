"use client"

import { useId, useState, type ReactNode } from "react"
import Image from "next/image"
import { ArrowLeft, ChevronDown, Trash2, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { resizePhoto } from "@/lib/koda-menu/files"
import { cn } from "@/lib/utils"

export function MenuField({ label, hint, children }: { label: string; hint?: string; children: (id: string, descriptionId?: string) => ReactNode }) {
  const id = useId()
  const descriptionId = hint ? `${id}-hint` : undefined
  return (
    <div className="grid gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children(id, descriptionId)}
      {hint ? <p id={descriptionId} className="text-sm text-muted-foreground">{hint}</p> : null}
    </div>
  )
}

export function PhotoFields({ label, photos, onChange, limit = 5 }: { label: string; photos: string[]; onChange: (photos: string[]) => void; limit?: number }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  return (
    <div className="space-y-3">
      <MenuField label={label} hint={limit === 1 ? "Una imagen JPG, PNG o WebP." : "Hasta 5 fotos JPG, PNG o WebP. El orden define cuál aparece primero."}>
        {(id, descriptionId) => (
          <Input id={id} aria-describedby={descriptionId} disabled={busy || photos.length >= limit} type="file" accept="image/jpeg,image/png,image/webp" multiple={limit > 1} onChange={async event => {
            const files = Array.from(event.currentTarget.files ?? [])
            event.currentTarget.value = ""
            if (!files.length) return
            setError("")
            if (photos.length + files.length > limit) { setError(`Puedes guardar hasta ${limit} imágenes.`); return }
            setBusy(true)
            try {
              onChange([...photos, ...await Promise.all(files.map(resizePhoto))])
            } catch (error) {
              setError(error instanceof Error ? error.message : "No se pudieron cargar las fotos.")
            } finally {
              setBusy(false)
            }
          }} />
        )}
      </MenuField>
      {busy ? <p role="status" className="text-sm text-muted-foreground">Preparando fotos…</p> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {photos.length ? (
        <ol className="flex flex-wrap gap-3">
          {photos.map((src, index) => (
            <li key={index} className="w-25 min-w-0 rounded-lg border bg-card p-1">
              <div className="relative aspect-square overflow-hidden rounded-md bg-muted">
                <Image src={src} unoptimized alt={`Foto ${index + 1}`} fill sizes="90px" className="object-cover" />
              </div>
              <div className="flex justify-center">
                {limit > 1 ? <Button variant="ghost" size="icon" disabled={busy || index === 0} aria-label={`Adelantar foto ${index + 1}`} onClick={() => {
                  const next = [...photos]
                  ;[next[index - 1], next[index]] = [next[index], next[index - 1]]
                  onChange(next)
                }}><ArrowLeft aria-hidden /></Button> : null}
                <Button variant="ghost" size="icon" disabled={busy} aria-label={`Quitar foto ${index + 1}`} onClick={() => onChange(photos.filter((_, photoIndex) => photoIndex !== index))}><Trash2 aria-hidden /></Button>
              </div>
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}

function MenuSettingsHeading({ icon: Icon, title, description, heading }: {
  icon: LucideIcon
  title: string
  description?: string
  heading?: boolean
}) {
  const Container = heading ? "div" : "span"
  const Title = heading ? "h3" : "span"
  return (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><Icon className="size-4" aria-hidden /></span>
      <Container className="min-w-0 flex-1 text-left">
        <Title className="block text-sm font-medium">{title}</Title>
        {description ? <span className="block text-xs text-muted-foreground">{description}</span> : null}
      </Container>
    </>
  )
}

function MenuSettingsExpansion({ id, expanded, children }: { id?: string; expanded: boolean; children: ReactNode }) {
  return (
    <div id={id} inert={!expanded} aria-hidden={!expanded}
      className={cn("grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none",
        expanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
      <div className="min-h-0 overflow-hidden">
        <div className="space-y-3 pt-4 pb-1">{children}</div>
      </div>
    </div>
  )
}

const settingsCard = "rounded-xl border bg-background/60 px-3.5 py-3"

type SettingsCardProps = {
  icon: LucideIcon
  title: string
  description?: string
  headerAction?: ReactNode
  children?: ReactNode
}

export function MenuOptionalSection({ icon, title, description, enabled, onToggle, headerAction, children }: SettingsCardProps & {
  enabled: boolean
  onToggle: (enabled: boolean) => void
}) {
  return (
    <section className={settingsCard}>
      <div className="flex items-center gap-3">
        {headerAction}
        <MenuSettingsHeading icon={icon} title={title} description={description} heading />
        <Switch label={title} checked={enabled} onCheckedChange={onToggle} />
      </div>
      {children != null ? <MenuSettingsExpansion expanded={enabled}>{children}</MenuSettingsExpansion> : null}
    </section>
  )
}

export function MenuSettingsDisclosure({ icon, title, description, expanded, onToggle, headerAction, children }: SettingsCardProps & {
  expanded: boolean
  onToggle: (expanded: boolean) => void
}) {
  const id = useId()
  return (
    <section className={settingsCard}>
      <div className="flex items-center gap-3">
        {headerAction}
        <button type="button" aria-expanded={expanded} aria-controls={id} onClick={() => onToggle(!expanded)}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          <MenuSettingsHeading icon={icon} title={title} description={description} />
          <ChevronDown aria-hidden className={cn("mr-1 size-4 shrink-0 transition-transform motion-reduce:transition-none", expanded && "rotate-180")} />
        </button>
      </div>
      <MenuSettingsExpansion id={id} expanded={expanded}>{children}</MenuSettingsExpansion>
    </section>
  )
}

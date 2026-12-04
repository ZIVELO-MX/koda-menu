"use client"

import { useState } from "react"
import { BookOpen, Check, ChevronDown, Code2, Copy, Download, ExternalLink, Eye, FileText, Globe, Pencil, Palette, Users, Utensils } from "lucide-react"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { MenuExample } from "@/lib/koda-menu/examples"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { mergeInventory, type InventoryExport } from "@/lib/koda-menu/import"
import { getPublication, type MenuDraft, type Product, type PublishedMenu } from "@/lib/koda-menu/model"
import { createPublicPath } from "@/lib/koda-menu/publication"
import { MenuEditor, MenuDesign } from "./menu-editor"
import { MenuField } from "./menu-fields"
import { MenuView } from "./menu-view"
import { MenuHeader, MenuSidebar, type MenuProfile, type MenuSection } from "./menu-navigation"
import { MenuOnboarding } from "./menu-onboarding"
import { MenuSettings } from "./menu-settings"

type Revision = { menu: PublishedMenu; link: string | null; draft: MenuDraft }
const tabs = [
  { value: "edit", label: "Editar", icon: Pencil },
  { value: "design", label: "Diseño", icon: Palette },
  { value: "preview", label: "Vista previa", icon: Eye },
  { value: "publish", label: "Publicación", icon: Globe },
]

const demoFormats = {
  digital: { icon: Utensils, description: "Explora categorías y fotos de platillos" },
  continuous: { icon: FileText, description: "Recorre el PDF de arriba a abajo" },
  book: { icon: BookOpen, description: "Pasa las páginas como en un libro" },
}

export function MenuWorkspace({ inventory, examples, development, onboarding }: {
  inventory: InventoryExport
  examples: MenuExample[]
  development: boolean
  onboarding: boolean
}) {
  const [profileIndex, setProfileIndex] = useState(0)
  const [showOnboarding, setShowOnboarding] = useState(onboarding)
  const [newDraft, setNewDraft] = useState<MenuDraft>()
  const example = examples[profileIndex]

  if (showOnboarding) return <MenuOnboarding examples={examples} onContinue={(format, name) => {
    setNewDraft({ name, intro: "", accent: "#a44a29", gallery: [], format, products: [], pdf: null, gap: 16 })
    setShowOnboarding(false)
  }} />

  return (
    <>
      <MenuWorkspaceEditor key={newDraft ? "onboarding" : example.id} initialDraft={newDraft ?? example.draft}
        initialEmail={example.email} inventory={inventory} demoPath={newDraft ? undefined : `/menu/${example.id}`} />
      {development ? (
        <div className="koda-admin-light fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 lg:bottom-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="outline"
                className="group min-h-11 gap-2 rounded-xl border-border bg-secondary px-3.5 shadow-md data-[state=open]:bg-accent">
                <Code2 aria-hidden="true" className="text-primary" />
                Demos
                <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground motion-safe:transition-transform group-data-[state=open]:rotate-180" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} collisionPadding={16}
              className="koda-admin-light w-72 max-w-[calc(100vw-2rem)] rounded-2xl border-border p-1.5 shadow-lg motion-reduce:animate-none">
              <DropdownMenuLabel className="px-2.5 py-2">Menús de prueba</DropdownMenuLabel>
              <DropdownMenuSeparator className="mx-1.5 mt-0 mb-1" />
              <DropdownMenuRadioGroup aria-label="Formato de prueba" value={newDraft ? "" : example.id} onValueChange={id => {
                const index = examples.findIndex(item => item.id === id)
                if (index < 0) return
                setNewDraft(undefined)
                setProfileIndex(index)
              }}>
                {examples.map(item => {
                  const { icon: Icon, description } = demoFormats[item.draft.format]
                  return (
                    <DropdownMenuRadioItem key={item.id} value={item.id}
                      className="group min-h-14 cursor-pointer gap-3 rounded-xl p-2.5 [&>span:first-child]:hidden">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-[#a13b16]">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{item.label}</span>
                        <span className="block text-xs text-muted-foreground">{description}</span>
                      </span>
                      <Check aria-hidden="true" className="size-4 text-[#a13b16] opacity-0 group-data-[state=checked]:opacity-100" />
                    </DropdownMenuRadioItem>
                  )
                })}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}
    </>
  )
}

const formatNames = { digital: "Menú digital", continuous: "PDF continuo", book: "PDF libro" }

function MenuWorkspaceEditor({ initialDraft, initialEmail, inventory, demoPath }: {
  initialDraft: MenuDraft
  initialEmail: string
  inventory: InventoryExport
  demoPath?: string
}) {
  const [draft, setDraft] = useState(initialDraft)
  const [revision, setRevision] = useState<Revision>()
  const [tab, setTab] = useState("edit")
  const [section, setSection] = useState<MenuSection>("menu")
  const [collapsed, setCollapsed] = useState(false)
  const [profile, setProfile] = useState<MenuProfile>({ name: "", email: initialEmail, photo: null })
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [publishedPreview, setPublishedPreview] = useState(false)
  const changed = revision?.draft !== draft
  const status = !revision ? "Borrador" : changed ? "Cambios sin publicar" : "Publicado"
  const preview: PublishedMenu | undefined = publishedPreview && revision
    ? revision.menu
    : draft.format === "digital" ? { ...draft, format: "digital" } : draft.pdf ? { ...draft, format: draft.format, pdf: draft.pdf } : undefined

  function update(patch: Partial<MenuDraft>) {
    setDraft(current => ({ ...current, ...patch }))
    setError("")
    setNotice("")
  }

  function changeProduct(id: string, patch: Partial<Product>) {
    setDraft(current => ({ ...current, products: current.products.map(product => product.id === id ? { ...product, ...patch } : product) }))
    setError("")
    setNotice("")
  }

  function applyProducts(products: Product[], message: string) {
    if (products.length > 150) {
      setError("El menú admite hasta 150 platillos.")
      return false
    }
    update({ products })
    setNotice(message)
    return true
  }

  function importInventory(payload: InventoryExport, selected: ReadonlySet<string>) {
    try {
      return applyProducts(mergeInventory(draft.products, payload, selected), "Se actualizó el borrador con los productos seleccionados.")
    } catch {
      setError("Revisa el formato del inventario de Koda.")
      return false
    }
  }

  async function publish() {
    setError("")
    setNotice("")
    setBusy(true)
    try {
      const menu = getPublication(draft)
      const path = await createPublicPath(menu)
      setRevision({ menu, draft, link: path ? window.location.origin + path : null })
      setNotice(path ? "La revisión está lista para compartir." : "La revisión está lista para consultar en la vista publicada de esta sesión.")
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo publicar el menú.")
    } finally {
      setBusy(false)
    }
  }

  async function exportPdf() {
    setExporting(true)
    setError("")
    try {
      const { exportDigitalMenu } = await import("./menu-export")
      await exportDigitalMenu(draft)
    } catch {
      setError("No se pudo exportar la carta. Intenta de nuevo.")
    } finally {
      setExporting(false)
    }
  }

  function navigate(next: MenuSection) {
    setSection(next)
    setError("")
    setNotice("")
  }

  const navigation = { business: draft.name || "Tu negocio", profile, section, onNavigate: navigate, collapsed, onToggle: () => setCollapsed(value => !value) }

  return (
    <div className="koda-admin-light min-h-screen bg-background">
      <DashboardShell sidebar={<MenuSidebar {...navigation} />} header={<MenuHeader {...navigation} />}>
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-foreground">{section === "menu" ? "Mi menú" : section === "settings" ? "Configuración" : "Equipo"}</h1>
              <p className="text-muted-foreground">{section === "menu" ? formatNames[draft.format] : section === "settings" ? "Administra los datos del negocio y tu perfil." : "Acceso al panel de tu negocio."}</p>
            </div>
            {section === "menu" ? <Badge variant={revision && !changed ? "default" : "secondary"} className="mt-1" aria-live="polite">{status}</Badge> : null}
          </div>
          {notice ? <p role="status" className="rounded-lg border bg-card p-3 text-sm">{notice}</p> : null}
          {error ? <p role="alert" className="rounded-lg border border-destructive/25 bg-card p-3 text-sm text-destructive">{error}</p> : null}
          <div key={section} className="menu-section-enter">
          {section === "settings" ? <MenuSettings name={draft.name} profile={profile} onName={name => update({ name })}
            onProfile={patch => setProfile(current => ({ ...current, ...patch }))} /> : section === "team" ? (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Users className="size-4" aria-hidden /> Gestión de equipo</CardTitle>
                <CardDescription>Las invitaciones y los permisos de equipo se habilitarán en una próxima etapa.</CardDescription>
              </CardHeader>
            </Card>
          ) : <Tabs value={tab} onValueChange={value => { setTab(value); setError(""); setNotice("") }} className="gap-4">
            <TabsList aria-label="Administrar menú" className="mx-auto grid h-auto w-full grid-cols-2 gap-1 sm:flex sm:w-fit">
              {tabs.map(({ value, label, icon: Icon }) => (
                <TabsTrigger key={value} value={value} className="min-h-11 px-3"><Icon aria-hidden /> {label}</TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="edit" className="menu-section-enter"><MenuEditor inventory={inventory} draft={draft} update={update} changeProduct={changeProduct}
              addCsv={products => applyProducts([...draft.products, ...products], `Se agregaron ${products.length} platillos al borrador.`)}
              importInventory={importInventory} /></TabsContent>
            <TabsContent value="design" className="menu-section-enter"><MenuDesign draft={draft} update={update} /></TabsContent>
            <TabsContent value="preview" className="menu-section-enter space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" aria-pressed={!publishedPreview} onClick={() => setPublishedPreview(false)}>Borrador</Button>
                <Button variant="outline" aria-pressed={publishedPreview} disabled={!revision} onClick={() => setPublishedPreview(true)}>Vista publicada</Button>
                {draft.format === "digital" && draft.products.length && !publishedPreview ? (
                  <Button variant="outline" className="sm:ml-auto" disabled={exporting} onClick={exportPdf}><Download aria-hidden />{exporting ? "Preparando PDF…" : "Exportar borrador a PDF"}</Button>
                ) : null}
              </div>
              {preview ? <MenuView key={publishedPreview ? "published" : "draft"} menu={preview} /> : (
                <Card><CardHeader><CardTitle>Carga un PDF para verlo aquí</CardTitle></CardHeader><CardContent>
                  <Button variant="outline" onClick={() => setTab("edit")}>Volver a Editar</Button>
                </CardContent></Card>
              )}
            </TabsContent>
            <TabsContent value="publish" className="menu-section-enter">
              <Card>
                <CardHeader><CardTitle>Publicar la carta</CardTitle><CardDescription>Los cambios del borrador solo aparecen al publicar una nueva revisión.</CardDescription></CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground">En este MVP, cada enlace contiene una revisión y funciona sin iniciar sesión. Comparte el nuevo enlace si publicas cambios. El borrador se conserva mientras esta pestaña siga abierta.</p>
                  {demoPath ? <Button variant="outline" asChild><a href={demoPath} target="_blank" rel="noreferrer"><ExternalLink aria-hidden /> Abrir carta de ejemplo</a></Button> : null}
                  {revision?.link ? (
                    <>
                      <MenuField label="URL de la revisión publicada">{id => <Input id={id} readOnly value={revision.link ?? ""} onFocus={event => event.currentTarget.select()} />}</MenuField>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(revision.link ?? "")
                            setNotice("Enlace copiado.")
                          } catch {
                            setNotice("Selecciona y copia el enlace en el campo de URL.")
                          }
                        }}><Copy aria-hidden /> Copiar enlace</Button>
                        <Button variant="outline" asChild><a href={revision.link} target="_blank" rel="noreferrer"><ExternalLink aria-hidden /> Abrir carta pública</a></Button>
                      </div>
                    </>
                  ) : revision ? (
                    <div className="space-y-3 rounded-lg border bg-muted p-3">
                      <p className="text-sm">Esta revisión incluye archivos demasiado grandes para llevarlos en el enlace de prueba. Puedes verla en esta sesión.</p>
                      <Button variant="outline" onClick={() => { setPublishedPreview(true); setTab("preview") }}>Abrir vista publicada</Button>
                    </div>
                  ) : null}
                  <Button disabled={busy || !changed} onClick={publish}><Globe aria-hidden /> {busy ? "Preparando revisión…" : "Publicar revisión"}</Button>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>}
          </div>
        </div>
      </DashboardShell>
    </div>
  )
}

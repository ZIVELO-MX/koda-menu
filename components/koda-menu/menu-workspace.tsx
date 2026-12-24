"use client"

import { LogoUploadTipProvider } from "./logo-upload-tip"
import { PdfUploadTipProvider } from "./pdf-upload-tip"

import { useEffect, useRef, useState } from "react"
import { Check, ChevronDown, Code2, Copy, ExternalLink, Eye, FileText, Pencil, Globe, Settings, Palette, Store, Users } from "lucide-react"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import type { MenuExample } from "@/lib/koda-menu/examples"
import { Tabs, TabsContent, TabsList, TabsTrigger, lineTabsClass, lineTabClass } from "@/components/ui/tabs"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Switch } from "@/components/ui/switch"
import { activeAnnouncement, getPublication, hiddenCover, menuPdfSource, type MenuBusiness, type MenuDraft, type PublishedMenu } from "@/lib/koda-menu/model"
import { readDataUrl } from "@/lib/koda-menu/files"
import type { ManagedPublication } from "@/lib/koda-menu/managed-publication"
import { createPublicPath, publicationPauseKey } from "@/lib/koda-menu/publication"
import { demoBusinessId, normalizePublicSlug, publicMenuUrl } from "@/lib/koda-menu/urls"
import { MenuDashboard } from "./menu-dashboard"
import { MenuPdfContent } from "./menu-pdf-content"
import { MenuAnnouncementPreference, MenuAppearance } from "./menu-preferences"
import { MenuField } from "./menu-fields"
import { MenuView } from "./menu-view"
import { MenuHeader, MenuSidebar, type MenuProfile, type MenuSection } from "./menu-navigation"
import { takeOnboardingPdf } from "@/lib/koda-menu/onboarding-handoff"
import { MenuOnboarding, type MenuOnboardingStep } from "./menu-onboarding"
import { MenuAnnouncementSettings } from "./menu-announcement"
import type { AccountEmailData } from "./account-email"
import { MenuBrand } from "./menu-brand"
import { MenuSettings } from "./menu-settings"
import { MenuQrSection } from "./menu-qr-section"
import { resolveCoverIconShape } from "./menu-cover-shape"

type Upload = { url: string; fields: Record<string, string>; uploadId: string }
type Revision = { menu: PublishedMenu; link: string | null; draft: MenuDraft; version?: string }
const tabs = [
  { value: "content", label: "Contenido", icon: FileText },
  { value: "design", label: "Diseño", icon: Palette },
  { value: "settings", label: "Configuración", icon: Settings },
  { value: "publish", label: "Publicación", icon: Globe },
]

export function MenuWorkspace({ examples, development, onboarding, onboardingExample, onboardingStep, sharedBusiness, account, needsActivation, persistent = false, publications, publicOrigin, demoUrl, canPublish = true }: {
  examples: MenuExample[]
  development: boolean
  onboarding: boolean
  onboardingExample?: PublishedMenu
  onboardingStep?: MenuOnboardingStep
  sharedBusiness?: MenuBusiness
  account?: AccountEmailData
  needsActivation?: boolean
  persistent?: boolean
  publicOrigin: string | null
  demoUrl: string
  publications?: Record<string, ManagedPublication | undefined>
  /** Solo los administradores del negocio en Core publican, pausan o reactivan. */
  canPublish?: boolean
}) {
  const [profileIndex, setProfileIndex] = useState(0)
  const [showOnboarding, setShowOnboarding] = useState(onboarding)
  const [newDraft, setNewDraft] = useState<MenuDraft>()
  const example: MenuExample = sharedBusiness ? {
    id: sharedBusiness.id,
    email: "",
    draft: {
      name: sharedBusiness.name, accent: sharedBusiness.brandColor, logoUrl: sharedBusiness.logoUrl,
      format: "continuous", pdf: null, gap: 16, intro: "", gallery: [], products: [], coverVisibility: hiddenCover,
      coverMark: sharedBusiness.logoUrl ? "logo" : "none",
    },
  } : examples[profileIndex]

  const saved = publications?.[example.id]
  function startDraft(pdf: NonNullable<MenuDraft["pdf"]>) {
    setNewDraft({ ...example.draft, format: "continuous", pdf, intro: "", gallery: [], logoUrl: sharedBusiness?.logoUrl ?? null, coverMark: sharedBusiness?.logoUrl ? "logo" : "none", coverVisibility: hiddenCover, announcement: undefined, announcements: undefined })
  }

  // Con cuenta Koda, el onboarding vive en /onboarding y deja aquí la carta que se subió.
  const sharedId = sharedBusiness?.id
  useEffect(() => {
    if (!sharedId) return
    let active = true
    takeOnboardingPdf(sharedId).then(pdf => { if (active && pdf) startDraft(pdf) }).catch(() => {})
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedId])

  const demoPath = newDraft || sharedBusiness ? undefined
    : example.id === demoBusinessId ? demoUrl : `/m/${example.id}`
  if (showOnboarding) return <MenuOnboarding businessId={example.id} businessName={example.draft.name} brand={sharedBusiness} example={onboardingExample} needsActivation={needsActivation} initialStep={onboardingStep} onContinue={pdf => {
    if (pdf) startDraft(pdf)
    setShowOnboarding(false)
  }} />

  return (
    <>
      <MenuWorkspaceEditor key={newDraft ? "onboarding" : example.id} initialDraft={newDraft ?? (saved ? { ...saved.menu, products: [], announcements: saved.menu.announcement ? [saved.menu.announcement] : [] } : example.draft)}
        persistent={persistent} saved={saved} publicOrigin={publicOrigin}
        showExampleMetrics={development} businessId={example.id} initialEmail={example.email} initialTab={newDraft ? "design" : "content"} demoPath={demoPath}
        signedIn={Boolean(sharedBusiness)} hasUploadedLogo={sharedBusiness?.hasUploadedLogo} canPublish={canPublish} account={account} />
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
              <DropdownMenuLabel className="px-2.5 py-2">Negocios de prueba</DropdownMenuLabel>
              <DropdownMenuSeparator className="mx-1.5 mt-0 mb-1" />
              <DropdownMenuRadioGroup aria-label="Negocio de prueba" value={newDraft ? "" : example.id} onValueChange={id => {
                const index = examples.findIndex(item => item.id === id)
                if (index < 0) return
                setNewDraft(undefined)
                setProfileIndex(index)
              }}>
                {examples.map(item => (
                  <DropdownMenuRadioItem key={item.id} value={item.id}
                    className="group min-h-14 cursor-pointer gap-3 rounded-xl p-2.5 [&>span:first-child]:hidden">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg" style={{ color: item.draft.accent, backgroundColor: `${item.draft.accent}1a` }}>
                      <Store aria-hidden="true" className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 font-medium">{item.draft.name}</span>
                    <Check aria-hidden="true" className="size-4 opacity-0 group-data-[state=checked]:opacity-100" style={{ color: item.draft.accent }} />
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ) : null}
    </>
  )
}

const formatNames = { digital: "Menú digital", continuous: "Vertical", horizontal: "Horizontal", book: "Libro" }

function MenuWorkspaceEditor({ initialDraft, businessId, initialEmail, initialTab, demoPath, showExampleMetrics, persistent, saved, publicOrigin, signedIn, hasUploadedLogo, canPublish, account }: {
  publicOrigin: string | null
  persistent: boolean
  saved?: ManagedPublication
  showExampleMetrics: boolean
  initialDraft: MenuDraft
  businessId: string
  initialEmail: string
  initialTab: string
  demoPath?: string
  signedIn: boolean
  hasUploadedLogo?: boolean
  canPublish: boolean
  account?: AccountEmailData
}) {
  const logoutForm = useRef<HTMLFormElement>(null)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [draft, setDraft] = useState(initialDraft)
  const [business, setBusiness] = useState<MenuBusiness>({
    id: businessId,
    name: initialDraft.name,
    brandColor: initialDraft.accent,
    logoUrl: initialDraft.logoUrl ?? null,
  })
  const [revision, setRevision] = useState<Revision | undefined>(() => saved ? { menu: saved.menu, link: publicMenuUrl(saved.publicSlug ?? saved.slug, publicOrigin), draft: initialDraft, version: saved.version } : undefined)
  const [publicSlug, setPublicSlug] = useState(saved?.publicSlug)
  const [slugChoice, setSlugChoice] = useState<string>()
  const [slugError, setSlugError] = useState("")
  const chosenSlug = normalizePublicSlug(slugChoice ?? draft.name)
  const needsPublicSlug = persistent && !publicSlug
  const [tab, setTab] = useState(initialTab)
  const [section, setSection] = useState<MenuSection>(initialTab === "content" ? "dashboard" : "menu")
  const [collapsed, setCollapsed] = useState(false)
  const [profile, setProfile] = useState<MenuProfile>({ name: "", email: initialEmail, photo: null })
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [publishedPreview, setPublishedPreview] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [paused, setPaused] = useState(saved?.paused ?? false)
  const changed = revision?.draft !== draft
  const status = !revision ? "Borrador" : paused ? "Publicación pausada" : changed ? "Cambios sin publicar" : "Publicado"
  const announcements = draft.announcements ?? (draft.announcement ? [draft.announcement] : [])
  const shownAnnouncement = activeAnnouncement(draft)
  const preview = draft.format !== "digital" && draft.pdf
    ? { ...draft, pdf: draft.pdf, announcement: draft.showAnnouncements === false ? undefined : shownAnnouncement }
    : undefined

  function setAvailability(link: string | null, active: boolean) {
    if (link) {
      try {
        const key = publicationPauseKey(new URL(link).pathname)
        if (active) localStorage.removeItem(key)
        else localStorage.setItem(key, "1")
      } catch {
        setError("El navegador no permite cambiar la disponibilidad de este enlace.")
        return false
      }
    }
    setPaused(!active)
    return true
  }

  async function publicationRequest(payload: object) {
    const response = await fetch(`/api/koda-menu/publications/${encodeURIComponent(businessId)}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
    const result = await response.json()
    if (!response.ok) {
      if (result.field === "publicSlug") {
        setSlugError(result.error)
        throw new Error("")
      }
      throw new Error(result.error ?? "No se pudo guardar la publicación.")
    }
    return result
  }

  async function sendUpload({ url, fields }: Upload, file: Blob, name: string) {
    const form = new FormData()
    for (const [key, value] of Object.entries(fields)) form.append(key, value)
    form.append("file", file, name)
    const response = await fetch(url, { method: "POST", body: form, credentials: "omit" })
    if (!response.ok) throw new Error("No se pudo subir la carta. Inténtalo de nuevo.")
  }

  async function uploadPdf(pdf: { name: string; data: string }) {
    const upload: Upload | null = await publicationRequest({ action: "upload-pdf" })
    if (!upload) return pdf
    const bytes = Uint8Array.from(atob(pdf.data), character => character.charCodeAt(0))
    await sendUpload(upload, new Blob([bytes], { type: "application/pdf" }), pdf.name)
    return { name: pdf.name, uploadId: upload.uploadId }
  }

  async function uploadPages(source: string) {
    const { renderPageImages } = await import("@/lib/koda-menu/page-images")
    const pages = await renderPageImages(source)
    const uploads: (Upload | null)[] = await publicationRequest({ action: "upload-pages", types: pages.map(({ image }) => image.type) })
    return await Promise.all(pages.map(async ({ image, text }, index) => {
      const upload = uploads[index]
      if (!upload) return { data: (await readDataUrl(image)).split(",")[1], text }
      await sendUpload(upload, image, `pagina-${index + 1}`)
      return { uploadId: upload.uploadId, text }
    }))
  }

  async function savePublication(payload: { action: "publish"; menu: PublishedMenu; publicSlug?: string } | { action: "availability"; paused: boolean }) {
    if (payload.action !== "publish" || payload.menu.format === "digital") return await saveChange(payload)
    const { menu } = payload
    const [pdf, pages] = await Promise.all([
      "data" in menu.pdf ? uploadPdf(menu.pdf) : menu.pdf,
      // Libro sigue leyendo el PDF. Las páginas ya publicadas se reutilizan en el servidor.
      menu.format === "book" || ("pages" in menu.pdf && menu.pdf.pages) ? undefined : uploadPages(menuPdfSource(menu.pdf)),
    ])
    return await saveChange({ ...payload, menu: { ...menu, pdf }, pages })
  }

  async function saveChange(change: object) {
    return await publicationRequest({ ...change, version: revision?.version ?? null }) as ManagedPublication
  }

  async function changeAvailability(active: boolean) {
    if (!revision) {
      if (active) await publish()
      return
    }
    if (!persistent) {
      if (setAvailability(revision.link, active)) setNotice(active ? "Publicación reactivada." : "Publicación pausada en este navegador.")
      return
    }
    setError("")
    setNotice("")
    setBusy(true)
    try {
      const saved = await savePublication({ action: "availability", paused: !active })
      setRevision({ ...revision, version: saved.version })
      setPaused(saved.paused)
      setNotice(active ? "Publicación reactivada." : "Publicación pausada.")
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "No se pudo cambiar la disponibilidad.")
    } finally {
      setBusy(false)
    }
  }

  function openPublishedPreview() {
    setPublishedPreview(true)
    setPreviewOpen(true)
  }

  function update(patch: Partial<MenuDraft>) {
    setDraft(current => ({ ...current, ...patch }))
    setError("")
    setNotice("")
  }

  function updateBusiness(patch: Partial<Omit<MenuBusiness, "id">>) {
    setBusiness(current => ({ ...current, ...patch }))
    setDraft(current => ({
      ...current,
      name: patch.name ?? current.name,
      logoUrl: patch.logoUrl === undefined ? current.logoUrl : patch.logoUrl,
      accent: current.colorMode !== "custom" && patch.brandColor ? patch.brandColor : current.accent,
    }))
  }

  async function publish() {
    setSlugError("")
    if (needsPublicSlug && !chosenSlug) {
      setSlugError("Escribe un nombre para la liga.")
      return
    }
    setError("")
    setNotice("")
    setBusy(true)
    try {
      const menu = getPublication(draft)
      if (persistent) {
        const saved = await savePublication({ action: "publish", menu: { ...menu, gallery: draft.gallery }, publicSlug: needsPublicSlug ? chosenSlug : undefined })
        const nextDraft = { ...draft, pdf: { ...saved.menu.pdf, updatedAt: draft.pdf?.updatedAt }, gallery: saved.menu.gallery }
        setDraft(current => current === draft ? nextDraft : current)
        setRevision({ menu: saved.menu, draft: nextDraft, link: publicMenuUrl(saved.publicSlug ?? saved.slug, publicOrigin), version: saved.version })
        setPaused(saved.paused)
        setPublicSlug(saved.publicSlug)
        setNotice(saved.paused ? "Se guardó la revisión. La publicación sigue pausada." : "La carta está publicada en su enlace permanente.")
        return
      }
      const path = await createPublicPath(menu)
      const link = path ? window.location.origin + path : null
      if (!setAvailability(link, !paused)) return
      setRevision({ menu, draft, link })
      setNotice(paused ? "Se guardó la revisión. La publicación sigue pausada."
        : path ? "La revisión está lista para compartir."
        : "La revisión está lista para consultar en la vista publicada de esta sesión.")
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo publicar el menú.")
    } finally {
      setBusy(false)
    }
  }

  function navigate(next: MenuSection) {
    setSection(next)
    setError("")
    setNotice("")
  }

  function openMenuTab(next: "content" | "publish") {
    setTab(next)
    navigate("menu")
  }

  async function copyLink(href: string) {
    try {
      await navigator.clipboard.writeText(new URL(href, window.location.origin).href)
      setNotice("Enlace copiado.")
    } catch {
      setNotice("No se pudo copiar el enlace.")
    }
  }

  const publication = revision
    ? {
        label: status,
        description: paused ? (persistent ? "La carta está pausada para visitantes." : "El enlace está pausado en este navegador.")
          : revision.link ? "Consulta la última revisión publicada." : "Esta revisión se puede ver en la sesión local.",
        href: !paused ? revision.link ?? undefined : undefined,
        online: !paused && Boolean(revision.link),
      }
    : demoPath
      ? { label: "Ejemplo en línea", description: "Carta de ejemplo disponible en esta demo.", href: demoPath, online: true }
      : { label: "Borrador", description: "Aún no has publicado la carta.", online: false }

  const headerPublicHref = revision
    ? publication.href
    : draft.pdf ? demoPath : undefined

  const heading = {
    dashboard: { title: "Panel", description: "Gestiona tu carta, anuncios y la publicación de tu menú." },
    menu: { title: "Mi menú", description: formatNames[draft.format] },
    announcements: { title: "Anuncios", description: "Promociones y mensajes que se muestran en tu menú." },
    qr: { title: "Código QR del menú", description: "Elige un formato y personaliza la pieza para compartir tu menú." },
    brand: { title: "Marca", description: "Nombre, color y logotipo de tu negocio." },
    settings: { title: "Configuración", description: "Administra tu perfil y consulta los datos de tu cuenta." },
    team: { title: "Equipo", description: "Acceso al panel de tu negocio." },
  }[section]
  const navigation = {
    business: draft.name || "Tu negocio", profile, section, onNavigate: navigate, collapsed,
    onToggle: () => setCollapsed(value => !value),
    onSignOut: signedIn ? () => setLogoutOpen(true) : undefined,
  }

  return (
    <LogoUploadTipProvider businessId={businessId} syncWithCore={signedIn} hasPriorUpload={Boolean(hasUploadedLogo || initialDraft.logoUrl)}>
    <PdfUploadTipProvider businessId={businessId} hasPriorUpload={Boolean(initialDraft.pdf)}>
    <div className="koda-admin-light min-h-screen bg-background">
      {signedIn && <>
        <form ref={logoutForm} method="post" action="/api/koda-core/session/logout" />
        <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
          <DialogContent showCloseButton={false} className="koda-admin-light">
            <DialogHeader>
              <DialogTitle>Cerrar sesión</DialogTitle>
              <DialogDescription>¿Estás seguro de que deseas cerrar sesión?</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="outline">Cancelar</Button></DialogClose>
              <Button type="button" variant="destructive" onClick={() => logoutForm.current?.requestSubmit()}>Cerrar sesión</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </>}
      <DashboardShell sidebar={<MenuSidebar {...navigation} />} header={<MenuHeader {...navigation} publicHref={headerPublicHref} isExample={!signedIn && !revision} />}>
        <div className="mx-auto max-w-6xl space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-foreground">{heading.title}</h1>
              <p className="text-muted-foreground">{heading.description}</p>
            </div>
            {preview && (section === "menu" || section === "dashboard" || section === "announcements") ? (
              <div className="flex flex-wrap gap-2">
              <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
                <DialogTrigger asChild><Button variant="outline" onClick={() => setPublishedPreview(false)}><Eye aria-hidden /> {section === "dashboard" ? "Vista previa" : "Ver menú"}</Button></DialogTrigger>
                <DialogContent className="koda-admin-light max-h-[90dvh] overflow-y-auto sm:max-w-4xl">
                  <DialogTitle>{publishedPreview ? "Versión publicada" : "Vista previa del menú"}</DialogTitle>
                  <DialogDescription>{publishedPreview ? "Revisión guardada." : "Borrador con los cambios actuales."}</DialogDescription>
                  <div className="flex flex-wrap gap-2">
                    <Button variant={publishedPreview ? "outline" : "secondary"} aria-pressed={!publishedPreview} onClick={() => setPublishedPreview(false)}>Borrador</Button>
                    <Button variant={publishedPreview ? "secondary" : "outline"} aria-pressed={publishedPreview} disabled={!revision} onClick={() => setPublishedPreview(true)}>Versión publicada</Button>
                  </div>
                  {publishedPreview && revision ? <MenuView menu={revision.menu} /> : preview ? <MenuView menu={preview} /> : <p className="text-sm text-muted-foreground">Sube un PDF para ver la carta.</p>}
                </DialogContent>
              </Dialog>
              {section === "dashboard" ? <Button onClick={() => openMenuTab("content")}><Pencil aria-hidden /> Editar contenido</Button> : null}
              </div>
            ) : null}
          </div>
          {notice ? <p role="status" className="rounded-lg border bg-card p-3 text-sm">{notice}</p> : null}
          {error ? <p role="alert" className="rounded-lg border border-destructive/25 bg-card p-3 text-sm text-destructive">{error}</p> : null}
          <div key={section} className="menu-section-enter">
          {section === "dashboard" ? (
            <MenuDashboard showExampleMetrics={showExampleMetrics} pdf={draft.pdf} announcement={shownAnnouncement} showAnnouncements={draft.showAnnouncements !== false}
              onToggleAnnouncements={showAnnouncements => update({ showAnnouncements })}
              onManageAnnouncements={() => navigate("announcements")} onEditContent={() => openMenuTab("content")}
              publication={publication} onPublication={() => openMenuTab("publish")} onCopy={copyLink} />
          ) : section === "qr" ? (
            <MenuQrSection business={business} iconName={draft.coverMark}
              logoShape={draft.coverMarkShape} iconShape={resolveCoverIconShape(draft.coverIconShape)} href={publication.href} onPublication={() => openMenuTab("publish")} />
          ) : section === "brand" ? <MenuBrand business={business} onBusiness={updateBusiness} />
          : section === "settings" ? <MenuSettings business={business} profile={profile} account={account}
            onProfile={patch => setProfile(current => ({ ...current, ...patch }))} /> : section === "announcements" ? (
            <MenuAnnouncementSettings announcements={announcements} onChange={announcements => update({ announcements })} />
          ) : section === "team" ? (
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Users className="size-4" aria-hidden /> Gestión de equipo</CardTitle>
                <CardDescription>Las invitaciones y los permisos de equipo se habilitarán en una próxima etapa.</CardDescription>
              </CardHeader>
            </Card>
          ) : <Tabs value={tab} onValueChange={value => { setTab(value); setError(""); setNotice("") }} className="gap-4">
            <TabsList aria-label="Administrar menú" className={lineTabsClass}>
              {tabs.map(({ value, label, icon: Icon }) => (
                <TabsTrigger key={value} value={value} className={lineTabClass}><Icon aria-hidden /> {label}</TabsTrigger>
              ))}
            </TabsList>
            <TabsContent value="content" className="menu-section-enter grid items-start gap-4 lg:grid-cols-2">
              <MenuPdfContent pdf={draft.pdf} onChange={pdf => update({ pdf })} />
              <MenuAnnouncementPreference summary announcement={shownAnnouncement} checked={draft.showAnnouncements !== false}
                onChange={showAnnouncements => update({ showAnnouncements })} onManage={() => navigate("announcements")} />
            </TabsContent>
            <TabsContent value="design" className="menu-section-enter">
              <MenuAppearance draft={draft} preview={preview} update={update} brandColor={business.brandColor} onSaveCover={patch => {
                if (patch.logoUrl !== undefined) setBusiness(current => ({ ...current, logoUrl: patch.logoUrl ?? null }))
                update(patch)
                setNotice("Cambios de portada guardados en el borrador.")
              }} />
            </TabsContent>
            <TabsContent value="settings" className="menu-section-enter max-w-2xl space-y-4">
              <MenuAnnouncementPreference checked={draft.showAnnouncements !== false}
                onChange={showAnnouncements => update({ showAnnouncements })} onManage={() => navigate("announcements")} />
            </TabsContent>
            <TabsContent value="publish" className="menu-section-enter">
              <Card className="shadow-none">
                <CardHeader className="flex flex-wrap items-center justify-between gap-3">
                  <CardTitle>Disponibilidad pública</CardTitle>
                  <Badge variant={revision && !paused ? "default" : "secondary"} aria-live="polite">{status}</Badge>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">Publicación activa</p>
                      <p className="text-sm text-muted-foreground">{persistent ? "Pausa o reactiva el mismo enlace público para todos los visitantes." : "La pausa del enlace de prueba se aplica en este navegador."}</p>
                    </div>
                    <Switch label="Publicación activa" checked={Boolean(revision && !paused)} disabled={!canPublish || busy || (!revision && !draft.pdf)}
                      onCheckedChange={active => void changeAvailability(active)} />
                  </div>
                  {/* La API también rechaza la publicación de quien no es administrador. */}
                  {!canPublish && <p role="status" className="rounded-lg border bg-muted p-3 text-sm">Tu rol en este negocio permite consultar la carta. Publicar, pausar o reactivar requiere a un administrador.</p>}
                  {canPublish && needsPublicSlug && <MenuField label="Nombre de la liga pública"
                    hint={chosenSlug ? publicMenuUrl(chosenSlug, publicOrigin) : "Usa el nombre de tu negocio o escribe otro disponible."}>
                    {(id, hint) => <div className="space-y-2">
                      <Input id={id} value={slugChoice ?? chosenSlug} maxLength={64} placeholder="cafe-jolgorio"
                        aria-invalid={Boolean(slugError)} aria-describedby={slugError ? `${id}-error` : hint}
                        onChange={event => { setSlugChoice(event.target.value); setSlugError("") }} />
                      {slugError && <p id={`${id}-error`} role="alert" className="text-sm text-destructive">{slugError}</p>}
                    </div>}
                  </MenuField>}
                  {revision?.link ? (
                    <>
                      <MenuField label={persistent ? "URL pública permanente" : "URL de la revisión publicada"}>{id => <Input id={id} readOnly placeholder="Enlace generado al publicar" value={revision.link ?? ""} onFocus={event => event.currentTarget.select()} />}</MenuField>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="outline" onClick={() => void copyLink(revision.link ?? "")}><Copy aria-hidden /> Copiar enlace</Button>
                        {!paused ? <Button variant="outline" asChild><a href={revision.link} target="_blank" rel="noreferrer"><ExternalLink aria-hidden /> Abrir carta pública</a></Button> : null}
                      </div>
                    </>
                  ) : revision ? (
                    <div className="space-y-3 rounded-lg border bg-muted p-3">
                      <p className="text-sm">Esta revisión incluye archivos demasiado grandes para llevarlos en el enlace de prueba. Puedes verla en esta sesión.</p>
                      <Button variant="outline" onClick={openPublishedPreview}>Abrir vista publicada</Button>
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-2 border-t pt-4">
                    {canPublish && <Button disabled={busy || (!changed && !needsPublicSlug) || !draft.pdf} onClick={publish}><Globe aria-hidden /> {busy ? "Preparando revisión…" : revision ? needsPublicSlug && !changed ? "Confirmar liga pública" : "Publicar cambios" : "Publicar carta"}</Button>}
                    {revision?.link ? <Button variant="ghost" onClick={openPublishedPreview}>Ver versión publicada</Button> : null}
                    {demoPath && !revision ? <Button variant="ghost" asChild><a href={demoPath} target="_blank" rel="noreferrer">Abrir carta de ejemplo <ExternalLink aria-hidden /><span className="sr-only">Abre en otra pestaña</span></a></Button> : null}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>}
          </div>
        </div>
      </DashboardShell>
    </div>
    </PdfUploadTipProvider>
    </LogoUploadTipProvider>
  )
}

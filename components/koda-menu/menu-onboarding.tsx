"use client"

import { LogoUploadTipProvider } from "./logo-upload-tip"
import { PdfUploadTipProvider } from "./pdf-upload-tip"

import { useRef, useState } from "react"
import Image from "next/image"
import {
  ArrowLeft, ArrowRight, Blocks, BookOpen, CalendarDays, Check, Ellipsis, FileText, Handshake, ImageIcon, Megaphone, QrCode, Search, Shapes, Share2, Users,
} from "lucide-react"
import { ProgressSteps } from "@/components/onboarding/barra-de-pasos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { type MenuBusiness, type MenuDraft, type PublishedMenu } from "@/lib/koda-menu/model"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { saveOnboardingPdf } from "@/lib/koda-menu/onboarding-handoff"
import { cn } from "@/lib/utils"
import { PdfFields } from "./menu-editor"
import { MenuView } from "./menu-view"
import { IconPicker } from "./menu-icon-picker"
import { MenuCoverLogo } from "./menu-cover-logo"

const steps = [
  { id: "intro", etiqueta: "Intro", obligatorio: false },
  { id: "business", etiqueta: "Datos", obligatorio: true },
  { id: "menu", etiqueta: "Carta", obligatorio: false },
  { id: "source", etiqueta: "Cómo nos conociste", obligatorio: false },
  { id: "plan", etiqueta: "Plan", obligatorio: true },
] as const

// Las mismas opciones, valores y orden que `ORIGENES` en Koda Fidelity.
const sources = [
  { value: "REFERRAL", label: "Un conocido me lo recomendó", Icon: Users },
  { value: "SOCIAL", label: "Lo vi en redes sociales", Icon: Share2 },
  { value: "SEARCH", label: "Lo busqué en internet", Icon: Search },
  { value: "KODA_POS", label: "Soy usuario del ecosistema Koda", Icon: Blocks },
  { value: "EVENT", label: "Lo conocí en un evento", Icon: CalendarDays },
  { value: "SALES_TEAM", label: "El equipo de ventas hace buen trabajo", Icon: Handshake },
  { value: "OTHER", label: "Otro", Icon: Ellipsis },
] as const

const categories = ["Café", "Restaurante", "Bar", "Panadería", "Comida rápida", "Retail", "Otro"]

const highlights = [
  { Icon: FileText, text: "Sube la carta de tu negocio en PDF y actualízala cuando quieras." },
  { Icon: QrCode, text: "Compártela con un enlace y un código QR que no cambian." },
  { Icon: Megaphone, text: "Muestra anuncios y promociones al abrir la carta." },
]

const included = ["Publicar y actualizar tu carta en PDF", "Compartir el mismo enlace y código QR", "Mostrar anuncios en tu carta"]

type Step = (typeof steps)[number]["id"]

export type MenuOnboardingStep = Step

export function MenuOnboarding({ businessId, businessName, brand, example, needsActivation, registerBusiness, initialStep = "intro", onContinue }: {
  businessId: string
  businessName: string
  brand?: MenuBusiness
  example?: PublishedMenu
  needsActivation?: boolean
  /** La cuenta Koda aún no tiene negocio: el paso Datos lo registra en Core. */
  registerBusiness?: boolean
  initialStep?: Step
  /** `pdf` es null si se saltó el paso Carta. */
  onContinue?: (pdf: MenuDraft["pdf"]) => void
}) {
  const [step, setStep] = useState<Step>(initialStep)
  const [details, setDetails] = useState({ ownerName: "", name: "", category: "", iconName: "", logo: "" })
  const [markMode, setMarkMode] = useState<"icon" | "logo">("icon")
  const [missing, setMissing] = useState({ name: false, category: false })
  const [saving, setSaving] = useState(false)
  const [pdf, setPdf] = useState<MenuDraft["pdf"]>(null)
  const [source, setSource] = useState("")
  const [activating, setActivating] = useState(false)
  const [error, setError] = useState("")
  const uploadedLogo = useRef(false)
  const main = useRef<HTMLElement>(null)

  function goTo(next: Step) {
    setStep(next)
    main.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: "instant" })
  }

  // Registra el negocio en Koda Core y recarga en el paso Carta, ya con el
  // negocio vinculado a la cuenta.
  async function saveBusiness() {
    const name = details.name.trim()
    const next = { name: !name, category: !details.category }
    setMissing(next)
    if (next.name || next.category || saving) return
    setSaving(true)
    setError("")
    try {
      const response = await fetch("/api/koda-core/session/business", {
        method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ ...details, name, hasUploadedLogo: uploadedLogo.current, ownerName: details.ownerName.trim() }),
      })
      if (response.status === 401) return window.location.assign("/login")
      if (!response.ok) {
        setError(response.status === 403 ? "Confirma tu correo y vuelve a iniciar sesión para registrar el negocio."
          : response.status === 400 ? "Revisa los datos del negocio." : "No pudimos registrar tu negocio. Inténtalo de nuevo.")
        setSaving(false)
        return
      }
      window.location.assign("/onboarding?paso=carta")
    } catch {
      setError("No pudimos registrar tu negocio. Inténtalo de nuevo.")
      setSaving(false)
    }
  }

  async function finish() {
    if (activating) return
    if (needsActivation) {
      setActivating(true)
      setError("")
      try {
        const response = await fetch("/api/koda-core/session/activate", {
          method: "POST", headers: { Accept: "application/json" },
          body: new URLSearchParams({ business: businessId }),
        })
        if (response.status === 401) {
          window.location.assign("/login")
          return
        }
        if (!response.ok) throw new Error("Activation failed")
      } catch {
        setError("No pudimos activar Menu. Inténtalo de nuevo.")
        setActivating(false)
        return
      }
    }
    if (source) {
      try {
        localStorage.setItem(`koda-menu:onboarding-source:${businessId}`, source)
      } catch {
        // The optional answer must not block onboarding.
      }
    }
    if (onContinue) return onContinue(pdf)
    // En /onboarding: el panel en / toma la carta y abre el editor.
    try {
      if (pdf) await saveOnboardingPdf(businessId, pdf)
    } catch {
      // Si el navegador no deja guardarla, el panel abre sin la carta.
    }
    window.location.assign("/")
  }

  const BusinessIcon = getCardIcon(brand?.iconName)?.Icon ?? BookOpen

  return (
    <LogoUploadTipProvider onUpload={() => { uploadedLogo.current = true }}>
    <PdfUploadTipProvider businessId={businessId}>
    <div className="forced-light landing min-h-dvh">
      <div className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="space-y-5">
          <div className="flex items-center justify-center gap-2 font-semibold">
            <Image src="/koda-menu/logo.svg" width={32} height={32} alt="" />
            Koda Menu
          </div>
          <nav aria-label="Pasos de configuración"><ProgressSteps steps={steps} current={step} /></nav>
        </header>
        <main ref={main} tabIndex={-1} aria-label={steps.find(item => item.id === step)?.etiqueta}
          className="flex flex-1 flex-col justify-center py-8 focus:outline-none! focus:shadow-none! sm:py-12">
          {step === "intro" && <section className="mx-auto w-full max-w-lg space-y-6">
            <header className="space-y-2 text-center">
              <h1 className="text-3xl font-bold tracking-tight">Te damos la bienvenida a Koda Menu</h1>
              <p className="text-muted-foreground">En unos pasos dejamos lista la carta de tu negocio.</p>
            </header>
            <ul className="space-y-3">
              {highlights.map(({ Icon, text }) => <li key={text} className="flex items-center gap-3 rounded-xl border bg-card p-4 text-sm">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><Icon className="size-5" aria-hidden /></span>
                {text}
              </li>)}
            </ul>
          </section>}

          {step === "business" && registerBusiness && <section className="mx-auto w-full max-w-md space-y-6">
            <header className="space-y-2 text-center">
              <h1 className="text-3xl font-bold tracking-tight">Tu negocio</h1>
              <p className="text-muted-foreground">Completa los datos de tu negocio. Se comparten entre Koda Menu y Koda Fidelity.</p>
            </header>
            <div className="space-y-2">
              <Label htmlFor="onboarding-owner">Tu nombre</Label>
              <Input id="onboarding-owner" value={details.ownerName} onChange={event => setDetails({ ...details, ownerName: event.target.value })}
                placeholder="Escribe tu nombre" autoComplete="name" maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="onboarding-business">Nombre del negocio</Label>
              <Input id="onboarding-business" value={details.name} required maxLength={80} autoFocus
                aria-invalid={missing.name || undefined} aria-describedby={missing.name ? "onboarding-business-error" : undefined}
                onChange={event => { setDetails({ ...details, name: event.target.value }); if (event.target.value.trim()) setMissing({ ...missing, name: false }) }}
                placeholder="Escribe el nombre del negocio" />
              {missing.name && <p id="onboarding-business-error" className="text-xs text-destructive">Completa el nombre del negocio.</p>}
            </div>
            <fieldset aria-describedby={missing.category ? "onboarding-category-error" : undefined}
              className="space-y-4">
              <legend className="text-sm font-medium">Categoría</legend>
              <div className="flex flex-wrap gap-2">
                {categories.map(category => <button key={category} type="button" aria-pressed={details.category === category}
                  onClick={() => { setDetails({ ...details, category }); setMissing({ ...missing, category: false }) }}
                  className={cn("min-h-10 rounded-full border px-4 text-sm transition-colors", details.category === category
                    ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/50 hover:text-foreground")}>
                  {category}
                </button>)}
              </div>
              {missing.category && <p id="onboarding-category-error" className="text-xs text-destructive">Selecciona la categoría del negocio.</p>}
            </fieldset>
            <div className="space-y-2">
              <div className="space-y-4">
                <p id="onboarding-mark" className="text-sm font-medium leading-none">Ícono o logo del negocio (opcional)</p>
                <Tabs value={markMode} onValueChange={value => { if (value === "icon" || value === "logo") setMarkMode(value) }}>
                  <TabsList aria-labelledby="onboarding-mark" className="w-full">
                    <TabsTrigger value="icon"><Shapes aria-hidden /> Ícono</TabsTrigger>
                    <TabsTrigger value="logo"><ImageIcon aria-hidden /> Logo</TabsTrigger>
                  </TabsList>
                  <TabsContent value="icon" className="pt-1">
                    <IconPicker value={details.iconName || null} onChange={iconName => setDetails({ ...details, iconName: iconName ?? "", logo: iconName ? "" : details.logo })} />
                  </TabsContent>
                  <TabsContent value="logo" className="pt-1">
                    <MenuCoverLogo src={details.logo || null} shape="rounded" onBusyChange={setSaving}
                      onChange={logo => setDetails({ ...details, logo: logo ?? "", iconName: logo ? "" : details.iconName })} />
                  </TabsContent>
                </Tabs>
              </div>
              <p className="text-xs text-muted-foreground">Puedes cambiarlo después desde el panel.</p>
            </div>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          </section>}

          {step === "business" && !registerBusiness && <section className="mx-auto w-full max-w-lg space-y-6">
            <header className="space-y-2 text-center">
              <h1 className="text-3xl font-bold tracking-tight">Tu negocio</h1>
              <p className="text-muted-foreground">Tu cuenta Koda ya está vinculada a este negocio. Usaremos el mismo perfil para preparar tu carta.</p>
            </header>
            <Card className="py-4 shadow-none">
              <CardContent className="flex items-center gap-4">
                {brand?.logoUrl ? <img src={brand.logoUrl} alt="" className="size-12 rounded-lg object-contain" referrerPolicy="no-referrer" />
                  : <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><BusinessIcon className="size-5" aria-hidden /></span>}
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold">{businessName}</p>
                  {brand?.category && <p className="text-sm text-muted-foreground">{brand.category}</p>}
                </div>
                {brand && <span aria-hidden className="size-4 shrink-0 rounded-full border" style={{ backgroundColor: brand.brandColor }} />}
              </CardContent>
            </Card>
          </section>}

          {step === "menu" && <section className="space-y-6">
            <header className="space-y-2 text-center">
              <h1 className="text-3xl font-bold tracking-tight">Prepara tu carta</h1>
              <p className="text-muted-foreground">Sube el PDF de tu negocio y explora el ejemplo para ver cómo se presenta una carta en Koda Menu.</p>
            </header>
            <div className="grid min-w-0 items-start gap-5 md:grid-cols-2">
              <PdfFields onboarding draft={{ pdf, format: "continuous", gap: 16 }}
                update={patch => { if (patch.pdf !== undefined) setPdf(patch.pdf) }} />
              <Card className="min-w-0 gap-3 shadow-none">
                <CardHeader>
                  <CardTitle>Carta de ejemplo</CardTitle>
                  <CardDescription>Así puede verse una carta al abrir el enlace o escanear el QR.</CardDescription>
                </CardHeader>
                <CardContent>
                  {example ? <div className="max-h-[28rem] overflow-auto rounded-lg border bg-muted/40"
                    tabIndex={0} role="region" aria-label="Páginas del PDF de ejemplo">
                      <MenuView menu={example} />
                    </div>
                    : <div className="grid min-h-44 place-items-center rounded-lg border border-dashed bg-muted/40 p-5 text-center text-sm text-muted-foreground">
                      <div className="space-y-2"><FileText className="mx-auto size-6" aria-hidden /><p>La carta de ejemplo no está disponible.</p></div>
                    </div>}
                </CardContent>
              </Card>
            </div>
          </section>}

          {step === "source" && <section className="mx-auto w-full max-w-md space-y-6">
            <header className="space-y-2 text-center">
              <h1 id="menu-source-title" className="text-3xl font-bold tracking-tight">¿Cómo nos conociste?</h1>
              <p className="text-muted-foreground">Tu respuesta nos ayuda a saber cómo llegan otros negocios a Koda Menu.</p>
            </header>
            <div role="group" aria-labelledby="menu-source-title" className="space-y-2">
              {sources.map(({ value, label, Icon }) => (
                <Button key={value} variant="outline" aria-pressed={source === value} onClick={() => setSource(value)}
                  className={cn("w-full justify-start gap-3 rounded-xl text-left", source === value && "border-primary bg-accent text-accent-foreground")}>
                  <Icon className="text-primary" aria-hidden />
                  {label}
                  {source === value && <Check className="ml-auto" aria-hidden />}
                </Button>
              ))}
            </div>
          </section>}

          {step === "plan" && <section className="mx-auto w-full max-w-md space-y-6">
            <header className="space-y-2 text-center">
              <h1 className="text-3xl font-bold tracking-tight">Activa tu plan de Menu</h1>
              <p className="text-muted-foreground">{pdf ? "Tu carta queda como borrador hasta que la publiques desde el panel." : "Podrás subir tu carta desde el panel cuando quieras."}</p>
            </header>
            <Card className="gap-5 rounded-2xl border-2 border-primary shadow-none">
              <CardHeader>
                <CardTitle asChild><h2 className="text-xl">Menu Gratis</h2></CardTitle>
                <CardDescription>Sin cobros ni datos de pago.</CardDescription>
                <p className="mt-2 text-3xl font-bold">$0 <span className="text-sm font-normal text-muted-foreground">MXN</span></p>
              </CardHeader>
              <CardContent className="space-y-6">
                <ul className="space-y-3 text-sm text-muted-foreground">
                  {included.map(item => <li key={item} className="flex gap-2.5"><Check className="size-4 shrink-0 text-accent-foreground" aria-hidden />{item}</li>)}
                </ul>
                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                <Button className="w-full" disabled={activating} onClick={() => void finish()}>
                  {activating ? "Activando Menu…" : "Continuar con Menu Gratis"} <ArrowRight aria-hidden />
                </Button>
              </CardContent>
            </Card>
          </section>}
        </main>
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t pt-5">
          {step !== "intro" && <Button variant="ghost" disabled={activating || saving}
            onClick={() => goTo(steps[steps.findIndex(item => item.id === step) - 1].id)}>
            <ArrowLeft aria-hidden /> Volver
          </Button>}
          <div className="ml-auto flex flex-wrap gap-2">
            {step === "intro" && <Button onClick={() => goTo("business")}>Empezar <ArrowRight aria-hidden /></Button>}
            {step === "business" && (registerBusiness
              ? <Button disabled={saving} onClick={() => void saveBusiness()}>{saving ? "Guardando…" : "Continuar"} <ArrowRight aria-hidden /></Button>
              : <Button onClick={() => goTo("menu")}>Continuar <ArrowRight aria-hidden /></Button>)}
            {/* La carta se puede subir después desde el panel. */}
            {step === "menu" && <>
              <Button variant="outline" onClick={() => { setPdf(null); goTo("source") }}>Saltar</Button>
              <Button disabled={!pdf} onClick={() => goTo("source")}>Continuar <ArrowRight aria-hidden /></Button>
            </>}
            {step === "source" && <>
              <Button variant="outline" onClick={() => { setSource(""); goTo("plan") }}>Saltar</Button>
              <Button disabled={!source} onClick={() => goTo("plan")}>Continuar <ArrowRight aria-hidden /></Button>
            </>}
          </div>
        </footer>
      </div>
    </div>
    </PdfUploadTipProvider>
    </LogoUploadTipProvider>
  )
}

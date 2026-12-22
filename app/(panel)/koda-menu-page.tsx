import type { Metadata } from "next"
import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { LocalDemoEventsMenu } from "@/components/koda-menu/local-demo-events-menu"
import { MenuWorkspace } from "@/components/koda-menu/menu-workspace"
import { loadExamplePublication, loadMenuExamples } from "@/lib/koda-menu/examples"
import { DirectEntry } from "@/lib/koda-core/direct-entry"
import { localDemoEnabled } from "@/lib/koda-core/local-demo"
import { localDemoProfiles } from "@/lib/koda-core/local-demo-profiles"
import { directAuthEnabled } from "@/lib/koda-core/server"
import { publicationSlug, publicationStore, readPublication } from "@/lib/koda-menu/publication-store"
import { demoMenuUrl, publicOrigin } from "@/lib/koda-menu/origins"
import { demoMenuSlug } from "@/lib/koda-menu/urls"
import "../menu-motion.css"

export const metadata: Metadata = { title: { absolute: "Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

export default async function KodaMenuPage({ searchParams }: { searchParams: Promise<{ onboarding?: string; business?: string; auth?: string }> }) {
  const development = process.env.NODE_ENV === "development"
  const query = await searchParams
  const store = publicationStore()
  const publicUrls = { publicOrigin: publicOrigin(), demoUrl: demoMenuUrl() }
  async function load(businessId: string) {
    return store && (await readPublication(store, publicationSlug(businessId)))?.record
  }
  if (directAuthEnabled()) {
    const demos = localDemoEnabled((await headers()).get("host"))
    // Sin negocio o con Menu por activar, el administrador sigue en /onboarding.
    return <DirectEntry query={query} register={() => redirect("/onboarding")} render={(profile, role, needsActivation, account) => {
      if (role === "admin" && needsActivation) redirect("/onboarding")
      async function BusinessWorkspace() {
        const record = await load(profile.id)
        // Eventos simula cambios en la carta de Café Hola Koda, como en Koda Fidelity.
        const events = demos && role === "admin" && profile.id === localDemoProfiles.negocio.businessId
        // La clave incluye la versión: un evento recarga el editor con la carta nueva.
        return <>
          <MenuWorkspace key={`${profile.id}:${record?.version ?? ""}`} examples={[]} development={false} onboarding={false} needsActivation={needsActivation} canPublish={role === "admin"} {...publicUrls}
          sharedBusiness={profile} account={account} persistent publications={record ? { [profile.id]: record } : undefined} />
          {events && <LocalDemoEventsMenu />}
        </>
      }
      return <BusinessWorkspace />
    }} />
  }
  const examples = await loadMenuExamples()
  const demoOnboarding = process.env.KODA_MENU_ONBOARDING === "1"
  const onboarding = demoOnboarding || (development && query.onboarding === "1")
  const local = store && "directory" in store
  const records = local ? await Promise.all(examples.map(async ({ id }) => [id, await load(id)] as const)) : []
  return <MenuWorkspace examples={examples} development={development || demoOnboarding} onboarding={onboarding} onboardingExample={onboarding ? await loadExamplePublication(demoMenuSlug) : undefined}
    {...publicUrls} persistent={Boolean(local)} publications={Object.fromEntries(records)} />
}

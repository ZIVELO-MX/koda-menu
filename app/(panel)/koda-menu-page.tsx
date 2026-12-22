import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { MenuWorkspace } from "@/components/koda-menu/menu-workspace"
import { loadExamplePublication, loadMenuExamples } from "@/lib/koda-menu/examples"
import { DirectEntry } from "@/lib/koda-core/direct-entry"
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
    // Sin negocio o con Menu por activar, el administrador sigue en /onboarding.
    return <DirectEntry query={query} register={() => redirect("/onboarding")} render={(profile, role, needsActivation) => {
      if (role === "admin" && needsActivation) redirect("/onboarding")
      async function BusinessWorkspace() {
        const record = await load(profile.id)
        return <MenuWorkspace key={profile.id} examples={[]} development={false} onboarding={false} needsActivation={needsActivation} canPublish={role === "admin"} {...publicUrls}
          sharedBusiness={profile} persistent publications={record ? { [profile.id]: record } : undefined} />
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

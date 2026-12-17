import type { Metadata } from "next"
import { MenuWorkspace } from "@/components/koda-menu/menu-workspace"
import { loadMenuExamples } from "@/lib/koda-menu/examples"
import { DirectEntry } from "@/lib/koda-core/direct-entry"
import { directAuthEnabled } from "@/lib/koda-core/server"
import { publicationSlug, publicationStore, readPublication } from "@/lib/koda-menu/publication-store"
import { demoMenuUrl, publicOrigin } from "@/lib/koda-menu/origins"
import "./menu-motion.css"

export const metadata: Metadata = { title: { absolute: "Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

export default async function KodaMenuPage({ searchParams }: { searchParams: Promise<{ onboarding?: string; business?: string; auth?: string }> }) {
  const development = process.env.NODE_ENV === "development"
  const [examples, query] = await Promise.all([loadMenuExamples(), searchParams])
  const store = publicationStore()
  const publicUrls = { publicOrigin: publicOrigin(), demoUrl: demoMenuUrl() }
  async function load(businessId: string) {
    return store && (await readPublication(store, publicationSlug(businessId)))?.record
  }
  if (directAuthEnabled()) {
    return <DirectEntry query={query} render={profile => {
      async function BusinessWorkspace() {
        const record = await load(profile.id)
        return <MenuWorkspace key={profile.id} examples={examples} development={false} onboarding={!record} {...publicUrls}
          sharedBusiness={profile} persistent publications={record ? { [profile.id]: record } : undefined} />
      }
      return <BusinessWorkspace />
    }} />
  }
  const demoOnboarding = process.env.KODA_MENU_ONBOARDING === "1"
  const onboarding = demoOnboarding || (development && query.onboarding === "1")
  const local = store && "directory" in store
  const records = local ? await Promise.all(examples.map(async ({ id }) => [id, await load(id)] as const)) : []
  return <MenuWorkspace examples={examples} development={development || demoOnboarding} onboarding={onboarding}
    {...publicUrls} persistent={Boolean(local)} publications={Object.fromEntries(records)} />
}

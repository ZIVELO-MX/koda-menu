import type { Metadata } from "next"
import { MenuWorkspace } from "@/components/koda-menu/menu-workspace"
import { loadMenuExamples } from "@/lib/koda-menu/examples"
import { DirectEntry } from "@/lib/koda-core/direct-entry"
import { directAuthEnabled } from "@/lib/koda-core/server"
import "./menu-motion.css"

export const metadata: Metadata = { title: { absolute: "Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

export default async function KodaMenuPage({ searchParams }: { searchParams: Promise<{ onboarding?: string; business?: string; auth?: string }> }) {
  const development = process.env.NODE_ENV === "development"
  const [examples, query] = await Promise.all([loadMenuExamples(), searchParams])
  if (directAuthEnabled()) {
    return <DirectEntry query={query} render={profile => (
      <MenuWorkspace key={profile.id} examples={examples} development={false} onboarding sharedBusiness={profile} />
    )} />
  }
  const demoOnboarding = process.env.KODA_MENU_ONBOARDING === "1"
  const onboarding = demoOnboarding || (development && query.onboarding === "1")
  return <MenuWorkspace examples={examples} development={development || demoOnboarding} onboarding={onboarding} />
}

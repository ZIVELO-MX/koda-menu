import type { Metadata } from "next"
import { MenuWorkspace } from "@/components/koda-menu/menu-workspace"
import { loadMenuExamples } from "@/lib/koda-menu/examples"
import "./menu-motion.css"

export const metadata: Metadata = { title: { absolute: "Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

export default async function KodaMenuPage({ searchParams }: { searchParams: Promise<{ onboarding?: string }> }) {
  const development = process.env.NODE_ENV === "development"
  const [examples, query] = await Promise.all([loadMenuExamples(), searchParams])
  const demoOnboarding = process.env.KODA_MENU_ONBOARDING === "1"
  const onboarding = demoOnboarding || (development && query.onboarding === "1")
  const pdfExamples = examples.filter(example => example.draft.format !== "digital")
  return <MenuWorkspace examples={pdfExamples} development={development || demoOnboarding} onboarding={onboarding} />
}

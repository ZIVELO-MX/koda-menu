import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { panelOrigin, publicOrigin } from "@/lib/koda-menu/origins"
import KodaMenuPage from "./koda-menu-page"

export const metadata: Metadata = { robots: { index: false, follow: false } }

type Search = Promise<{ onboarding?: string; business?: string; auth?: string }>

export default async function Home({ searchParams }: { searchParams: Search }) {
  const panel = panelOrigin()
  const publicSite = publicOrigin()
  const host = (await headers()).get("host")?.toLowerCase()

  if (panel && host !== new URL(panel).host) notFound()
  if (!panel && publicSite && host === new URL(publicSite).host) notFound()

  return <KodaMenuPage searchParams={searchParams} />
}

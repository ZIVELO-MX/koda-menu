import type { Metadata } from "next"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { MenuOnboarding } from "@/components/koda-menu/menu-onboarding"
import { loadExamplePublication } from "@/lib/koda-menu/examples"
import { panelOrigin } from "@/lib/koda-menu/origins"
import { demoMenuSlug } from "@/lib/koda-menu/urls"
import { DirectEntry } from "@/lib/koda-core/direct-entry"
import { directAuthEnabled } from "@/lib/koda-core/server"
import "../../menu-motion.css"

export const metadata: Metadata = { title: { absolute: "Configura Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

// Onboarding de una cuenta Koda: registra el negocio si aún no existe (paso
// Datos), prepara la carta y activa Menu. Al terminar vuelve al panel en /.
export default async function OnboardingPage({ searchParams }: {
  searchParams: Promise<{ business?: string; auth?: string; paso?: string }>
}) {
  await connection()
  const panel = panelOrigin()
  if (panel && (await headers()).get("host")?.toLowerCase() !== new URL(panel).host) notFound()
  // Sin Koda Core, el onboarding de ejemplo se abre en el panel con ?onboarding=1.
  if (!directAuthEnabled()) redirect(process.env.NODE_ENV === "development" ? "/?onboarding=1" : "/")

  const query = await searchParams
  const example = await loadExamplePublication(demoMenuSlug)
  return <DirectEntry query={query} register={() => <MenuOnboarding registerBusiness businessId="" businessName="" example={example} />}
    render={(profile, role, needsActivation) => {
      if (role !== "admin" || !needsActivation) redirect("/")
      return <MenuOnboarding businessId={profile.id} businessName={profile.name} brand={profile} example={example}
        needsActivation initialStep={query.paso === "carta" ? "menu" : undefined} />
    }} />
}

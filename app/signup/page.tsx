import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { MenuAccessLayout } from "@/components/auth/menu-access-layout"
import { MenuSignupForm } from "@/components/auth/menu-signup-form"
import { entryPath } from "@/lib/koda-core/entry-paths"
import { sharedLocalDemoEnabled } from "@/lib/koda-core/local-demo"
import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"

export const metadata: Metadata = { title: "Crear cuenta | Koda Menu", robots: { index: false, follow: false } }

export default async function SignupPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  await connection()
  if (!directAuthEnabled()) notFound()
  if (sharedLocalDemoEnabled()) redirect(entryPath("/login", null, "demo-signup"))
  const [query, account] = await Promise.all([searchParams, coreFetch("/v1/me")])
  if (account.ok) redirect("/")
  const message = query.auth === "invalid" ? "Revisa tu correo y los requisitos de la contraseña. Si ya tienes cuenta, inicia sesión."
    : query.auth === "retry" ? "Espera unos minutos antes de volver a intentarlo."
    : query.auth === "unavailable" ? "No pudimos completar el registro. Inténtalo de nuevo." : undefined

  return <MenuAccessLayout><MenuSignupForm error={message} /></MenuAccessLayout>
}

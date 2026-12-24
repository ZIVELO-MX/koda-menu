import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { MenuAccessLayout } from "@/components/auth/menu-access-layout"
import { MenuLoginForm } from "@/components/auth/menu-login-form"
import { headers } from "next/headers"
import { LocalDemoMenu } from "@/components/koda-menu/local-demo-menu"
import { localDemoEnabled } from "@/lib/koda-core/local-demo"
import { entryPath, isBusinessId } from "@/lib/koda-core/entry-paths"
import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"

export const metadata: Metadata = { title: "Inicia sesión | Koda Menu", robots: { index: false, follow: false } }

const messages = {
  invalid: "Revisa tu correo y contraseña e inténtalo de nuevo.",
  verify: "Confirma tu correo con el enlace que te enviamos y vuelve a entrar.",
  retry: "Espera un momento antes de intentarlo de nuevo.",
  unavailable: "No pudimos completar la solicitud. Inténtalo de nuevo.",
}

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ business?: string; auth?: string }>
}) {
  await connection()
  if (!directAuthEnabled()) notFound()
  const [query, reply] = await Promise.all([searchParams, coreFetch("/v1/me")])
  const business = isBusinessId(query.business) ? query.business : undefined
  const demoSignup = query.auth === "demo-signup"
  if (reply.ok && !demoSignup) redirect(entryPath("/", business))
  const error = !reply.ok && reply.status !== 401 && !demoSignup ? messages.unavailable
    : query.auth && Object.hasOwn(messages, query.auth) ? messages[query.auth as keyof typeof messages] : undefined

  // El demo heredado de Core rechaza el registro: el alta se prueba con Demos.
  const notice = demoSignup ? "Para probar un alta desde cero en local, abre Demos y elige Alta nueva."
    : query.auth === "signup" ? "Si tu correo es nuevo, ya puedes iniciar sesión; si ya tenías una cuenta, te enviamos cómo entrar. Si recibiste un correo de confirmación, ábrelo primero."
    : query.auth === "confirmed" ? "Inicia sesión con tu cuenta Koda para continuar."
    : query.auth === "password-changed" ? "Cambiaste tu contraseña. Inicia sesión con la nueva." : undefined
  const demos = localDemoEnabled((await headers()).get("host"))
  return (
    <MenuAccessLayout>
      <MenuLoginForm error={error} notice={notice} business={business} signupEnabled={!demoSignup} />
      {demos && <LocalDemoMenu sharedCore={process.env.KODA_LOCAL_SHARED_CORE === "true"} openInitially={demoSignup} />}
    </MenuAccessLayout>
  )
}

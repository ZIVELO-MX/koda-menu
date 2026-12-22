import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { MenuAccessLayout } from "@/components/auth/menu-access-layout"
import { MenuForgotPasswordForm } from "@/components/auth/menu-password-reset-forms"
import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"

export const metadata: Metadata = { title: "Recupera tu contraseña | Koda Menu", robots: { index: false, follow: false } }

const notices = {
  sent: "Si el correo tiene una cuenta Koda, te enviamos un enlace para cambiar la contraseña. Revisa tu bandeja de entrada.",
}
const errors = {
  invalid: "Revisa el correo e inténtalo de nuevo.",
  expired: "El enlace ya no es válido. Pide uno nuevo.",
  retry: "Espera unos minutos antes de volver a intentarlo.",
  unavailable: "No pudimos completar la solicitud. Inténtalo de nuevo.",
}

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  await connection()
  if (!directAuthEnabled()) notFound()
  const [query, account] = await Promise.all([searchParams, coreFetch("/v1/me")])
  if (account.ok) redirect("/")
  const auth = query.auth ?? ""
  return (
    <MenuAccessLayout>
      <MenuForgotPasswordForm
        notice={Object.hasOwn(notices, auth) ? notices[auth as keyof typeof notices] : undefined}
        error={Object.hasOwn(errors, auth) ? errors[auth as keyof typeof errors] : undefined} />
    </MenuAccessLayout>
  )
}

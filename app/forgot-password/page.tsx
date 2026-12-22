import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { MenuAccessLayout } from "@/components/auth/menu-access-layout"
import { MenuForgotPasswordForm } from "@/components/auth/menu-password-reset-forms"
import { resetErrors } from "@/lib/koda-core/reset-errors"
import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"

export const metadata: Metadata = { title: "Recupera tu contraseña | Koda Menu", robots: { index: false, follow: false } }

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ auth?: string }> }) {
  await connection()
  if (!directAuthEnabled()) notFound()
  const [query, account] = await Promise.all([searchParams, coreFetch("/v1/me")])
  if (account.ok) redirect("/")
  const auth = query.auth ?? ""
  return (
    <MenuAccessLayout>
      <MenuForgotPasswordForm
        sent={auth === "sent"}
        error={Object.hasOwn(resetErrors, auth) ? resetErrors[auth as keyof typeof resetErrors] : undefined} />
    </MenuAccessLayout>
  )
}

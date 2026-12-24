import type { Metadata } from "next"
import { notFound, redirect } from "next/navigation"
import { connection } from "next/server"
import { MenuAccessLayout } from "@/components/auth/menu-access-layout"
import { MenuResetPasswordForm } from "@/components/auth/menu-password-reset-forms"
import { readPasswordRules } from "@/lib/koda-core/auth-policy"
import { directAuthEnabled } from "@/lib/koda-core/server"

// El enlace del correo trae el token en la URL: next.config.ts evita que viaje como
// Referer y el formulario lo quita de la dirección al abrir.
export const metadata: Metadata = {
  title: "Cambia tu contraseña | Koda Menu", robots: { index: false, follow: false },
}

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  await connection()
  if (!directAuthEnabled()) notFound()
  const { token } = await searchParams
  if (typeof token !== "string" || !token || token.length > 512) redirect("/forgot-password?auth=expired")
  return <MenuAccessLayout><MenuResetPasswordForm token={token} passwordRules={await readPasswordRules()} /></MenuAccessLayout>
}

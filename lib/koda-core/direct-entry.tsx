import type { ReactNode } from "react"
import { redirect } from "next/navigation"
import { BookOpen, Store } from "lucide-react"
import { MenuAccessLayout } from "@/components/auth/menu-access-layout"
import type { AccountEmailData } from "@/components/koda-menu/account-email"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import type { MenuBusiness } from "@/lib/koda-menu/model"
import { entryPath } from "./entry-paths"
import { maskedEmail } from "./masked-email"
import { coreFetch } from "./server"

type AccountBusiness = { id: string; name: string; role: "admin" | "member"; products: string[] }

function Entry({ title, description, children }: {
  title: string
  description: string
  children?: ReactNode
}) {
  return (
    <MenuAccessLayout>
      <Card className="w-full max-w-md rounded-[14px] py-8 shadow-[0_12px_32px_rgba(28,27,23,0.12),0_2px_4px_rgba(28,27,23,0.04)]">
        <CardHeader>
          <span className="mb-2 grid size-11 place-items-center rounded-lg bg-accent text-accent-foreground"><BookOpen className="size-5" aria-hidden /></span>
          <CardTitle asChild><h1 className="text-balance text-2xl leading-tight">{title}</h1></CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        {children && <CardContent className="space-y-4">{children}</CardContent>}
        <CardFooter className="justify-end border-t pt-4">
          <form method="post" action="/api/koda-core/session/logout">
            <Button type="submit" variant="ghost" className="min-h-11 text-muted-foreground">Cerrar sesión</Button>
          </form>
        </CardFooter>
      </Card>
    </MenuAccessLayout>
  )
}

function Support() {
  return <p className="text-sm text-muted-foreground">Si necesitas ayuda, escribe a <a className="font-medium underline underline-offset-4" href="mailto:soporte@zivelo.dev">soporte@zivelo.dev</a>.</p>
}

export async function DirectEntry({ query, render, register }: {
  query: { business?: string; auth?: string }
  /** La cuenta Koda aún no tiene negocio: el onboarding lo registra. */
  register: () => ReactNode
  render: (profile: MenuBusiness, role: AccountBusiness["role"], needsActivation: boolean, account?: AccountEmailData) => ReactNode
}) {
  const reply = await coreFetch("/v1/me")
  if (reply.status === 401) redirect(entryPath("/login", query.business))
  if (!reply.ok) return <Entry title="Koda Menu no está disponible" description="No pudimos verificar tu cuenta. Vuelve a intentarlo en unos minutos."><Support /></Entry>

  const { user, businesses }: { user?: { email: string | null; emailVerified?: boolean }; businesses: AccountBusiness[] } = await reply.json()
  if (!businesses.length) return register()
  if (businesses.length !== 1) return <Entry title="Revisa el negocio vinculado" description="Koda Menu necesita un solo negocio asociado a tu cuenta. Contacta a soporte para corregir la vinculación."><Support /></Entry>

  const [business] = businesses
  const profile = await coreFetch(`/v1/businesses/${encodeURIComponent(business.id)}`)
  if (profile.status === 401) redirect(entryPath("/login", business.id))
  if (!profile.ok) return <Entry title="No pudimos abrir el negocio" description="No pudimos recuperar su perfil."><Support /></Entry>
  const record: MenuBusiness = await profile.json()

  const needsActivation = !business.products.includes("menu")
  if (needsActivation && business.role === "member") {
    return (
      <Entry title="Koda Menu está pendiente de activación" description="Pide a un administrador de tu negocio que active el plan gratis.">
        <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
          {record.logoUrl ? <img src={record.logoUrl} alt="" className="size-10 shrink-0 rounded-md bg-card object-contain" referrerPolicy="no-referrer" />
            : <span className="grid size-10 shrink-0 place-items-center rounded-md border bg-card"><Store className="size-5 text-muted-foreground" aria-hidden /></span>}
          <p className="min-w-0 flex-1 break-words text-sm font-semibold">{record.name}</p>
          <span aria-hidden className="size-4 shrink-0 rounded-full border" style={{ backgroundColor: record.brandColor }} />
        </div>
        <Support />
      </Entry>
    )
  }

  return render(record, business.role, needsActivation, user?.email ? { email: maskedEmail(user.email), verified: user.emailVerified } : undefined)
}

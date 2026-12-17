import type { ReactNode } from "react"
import type { MenuBusiness } from "@/lib/koda-menu/model"
import { coreFetch } from "./server"

type AccountBusiness = { id: string; name: string; role: "admin" | "member"; products: string[] }

function Entry({ children }: { children: ReactNode }) {
  return <main className="koda-admin-light grid min-h-screen place-items-center bg-background p-5">
    <section className="w-full max-w-sm space-y-5">
      <h1 className="text-3xl font-semibold tracking-tight">Koda Menu</h1>
      {children}
    </section>
  </main>
}

const button = "rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
const field = "rounded-lg border border-input bg-background px-3 py-2"
const messages: Record<string, string> = {
  invalid: "Revisa tu correo y contraseña e inténtalo de nuevo.",
  retry: "Espera un momento antes de intentarlo de nuevo.",
  unavailable: "No pudimos completar la solicitud. Inténtalo de nuevo.",
}

function Support() {
  return <p>Si necesitas ayuda, escribe a <a className="underline" href="mailto:soporte@zivelo.dev">soporte@zivelo.dev</a>.</p>
}

function SignOut() {
  return <form action="/api/koda-core/session/logout" method="post">
    <button type="submit" className="text-sm underline">Cerrar sesión</button>
  </form>
}

export async function DirectEntry({ query, render }: {
  query: { business?: string; auth?: string }
  render: (profile: MenuBusiness) => ReactNode
}) {
  const reply = await coreFetch("/v1/me")
  if (reply.status === 401) return <Entry>
    <h2 className="text-xl font-medium">Inicia sesión con tu cuenta Koda</h2>
    {query.auth && Object.hasOwn(messages, query.auth) && <p role="alert">{messages[query.auth]}</p>}
    <form action="/api/koda-core/session/login" method="post" className="grid gap-4">
      <label className="grid gap-1">Correo
        <input className={field} name="email" type="email" autoComplete="username" maxLength={254} required />
      </label>
      <label className="grid gap-1">Contraseña
        <input className={field} name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit" className={button}>Iniciar sesión</button>
    </form>
  </Entry>
  if (!reply.ok) return <Entry><p>No pudimos conectar con Koda.</p><Support /><SignOut /></Entry>

  const { businesses }: { businesses: AccountBusiness[] } = await reply.json()
  const business = query.business
    ? businesses.find(item => item.id === query.business)
    : businesses.length === 1 ? businesses[0] : undefined
  if (!business) return <Entry>
    {businesses.length ? <>
      <p>Elige un negocio para continuar.</p>
      {businesses.map(item => <p key={item.id}><a className="underline"
        href={`?business=${encodeURIComponent(item.id)}`}>{item.name}</a></p>)}
    </> : <><p>Tu cuenta aún no tiene un negocio vinculado.</p><Support /></>}
    <SignOut />
  </Entry>

  if (!business.products.includes("menu")) return <Entry>
    <h2 className="text-xl font-medium">{business.name}</h2>
    {query.auth === "unavailable" && <p role="alert">{messages.unavailable}</p>}
    {business.role === "admin" ? <form method="post" action="/api/koda-core/session/activate">
      <input type="hidden" name="business" value={business.id} />
      <button className={button} type="submit">Activar Koda Menu</button>
    </form> : <><p>Un administrador del negocio puede activar Menu.</p><Support /></>}
    <SignOut />
  </Entry>

  const profile = await coreFetch(`/v1/businesses/${encodeURIComponent(business.id)}`)
  if (!profile.ok) return <Entry><p>No pudimos recuperar el perfil del negocio.</p><Support /><SignOut /></Entry>
  const record: MenuBusiness = await profile.json()
  return <>{render(record)}
    <div className="fixed right-4 top-4 z-40 rounded-lg border bg-background px-3 py-2"><SignOut /></div>
  </>
}

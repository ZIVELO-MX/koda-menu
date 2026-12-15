import type { ReactNode } from "react"
import { coreConfig, coreFetch } from "@/lib/koda-core/session"

export type CoreBusiness = { id: string; name: string; brandColor: string; logoUrl: string | null }
type AccountBusiness = { id: string; name: string; role: "admin" | "member"; products: string[] }

function Entry({ children }: { children: ReactNode }) {
  return <main className="grid min-h-screen place-items-center p-6">
    <div className="w-full max-w-md space-y-4">
      <h1 className="text-3xl font-semibold">Koda Menu</h1>
      {children}
    </div>
  </main>
}

export async function CoreEntry({ query, render }: {
  query: { core?: string; business?: string }
  render: (profile: CoreBusiness) => ReactNode
}) {
  const reply = await coreFetch("/v1/me")
  if (!reply.ok) {
    return <Entry>
      {query.core === "sign_in_required" && <p>Inicia sesión en Fidelity y vuelve a Koda Menu.</p>}
      {(query.core === "unavailable" || reply.status !== 401) && <Support />}
      <a className="underline" href="/api/koda-core/session/start">Continuar con mi cuenta Koda</a>
      <p><a className="underline" href={new URL("/login", coreConfig()!.fidelity).href}>Abrir Fidelity</a></p>
    </Entry>
  }

  const { businesses }: { businesses: AccountBusiness[] } = await reply.json()
  const business = businesses.find(item => item.id === query.business)
    ?? (businesses.length === 1 ? businesses[0] : null)
  if (!business) return <Entry>
    {businesses.length ? <>
      <p>Elige un negocio para continuar.</p>
      {businesses.map(item => <p key={item.id}><a className="underline"
        href={`?business=${encodeURIComponent(item.id)}`}>{item.name}</a></p>)}
    </> : <Support />}
  </Entry>

  if (!business.products.includes("menu")) return <Entry>
    <p>{business.name}</p>
    {query.core === "unavailable" || business.role !== "admin" ? <Support /> :
      <form method="post" action="/api/koda-core/session/activate">
        <input type="hidden" name="business" value={business.id} />
        <button className="rounded-lg bg-primary px-4 py-2 text-primary-foreground" type="submit">Activar Koda Menu</button>
      </form>}
  </Entry>

  const profile = await coreFetch(`/v1/businesses/${encodeURIComponent(business.id)}`)
  if (!profile.ok) return <Entry><Support /></Entry>
  const record: CoreBusiness = await profile.json()
  return record.name.trim() ? render(record) : <Entry><Support /></Entry>
}

function Support() {
  return <p>No pudimos completar el alta en Koda Menu. Contacta a <a className="underline"
    href="mailto:soporte@zivelo.dev">soporte@zivelo.dev</a>.</p>
}

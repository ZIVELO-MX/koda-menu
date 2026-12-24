import { cookies, headers as requestHeaders } from "next/headers"
import { clientIp } from "@/lib/koda-core/client-ip"
import { coreOrigin, panelOrigin } from "@/lib/koda-menu/origins"

// La sesión viaja en `__Host-`. Sin prefijo solo se acepta con un Core local: esa
// variante la puede plantar un subdominio.
const localSessionName = "amplifygen3.session_token"
const sessionName = `__Host-${localSessionName}`

export function directAuthEnabled() {
  return process.env.KODA_MENU_DIRECT_AUTH === "true" || Boolean(process.env.KODA_CORE_URL)
    || (process.env.NODE_ENV === "production" && Boolean(panelOrigin()))
}

export async function coreFetch(path: string, method = "GET", body?: object) {
  const core = coreOrigin()
  const origin = panelOrigin()
  if (!core || !origin) return new Response(null, { status: 503 })

  const jar = await cookies()
  const session = jar.get(sessionName) ?? (core.startsWith("http:") ? jar.get(localSessionName) : undefined)
  const cookie = session?.value && `${session.name}=${encodeURIComponent(session.value)}`
  const headers = new Headers({ Origin: origin })
  if (cookie && !["/v1/session/login", "/v1/session/signup"].includes(path)) headers.set("Cookie", cookie)
  if (body) headers.set("Content-Type", "application/json")
  // Core cuenta los intentos de todos los productos. La clave prueba que llama el
  // servidor de Menu; sin ella Core no usa la IP de la persona.
  const appToken = process.env.KODA_MENU_APP_TOKEN
  if (appToken && path.startsWith("/v1/session/")) {
    headers.set("X-Api-Key", appToken)
    const ip = clientIp(await requestHeaders())
    if (ip) headers.set("X-Koda-Client-IP", ip)
  }
  try {
    return await fetch(new URL(path, core), {
      method, headers, body: body && JSON.stringify(body), cache: "no-store",
      redirect: "error", signal: AbortSignal.timeout(12_000),
    })
  } catch {
    return new Response(null, { status: 503 })
  }
}

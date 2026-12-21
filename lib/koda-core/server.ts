import { cookies } from "next/headers"
import { coreOrigin, panelOrigin } from "@/lib/koda-menu/origins"

const sessionNames = new Set([
  "__Host-amplifygen3.session_token", "__Secure-amplifygen3.session_token",
  "amplifygen3.session_token",
])

export function directAuthEnabled() {
  return process.env.KODA_MENU_DIRECT_AUTH === "true" || Boolean(process.env.KODA_CORE_URL)
    || (process.env.NODE_ENV === "production" && Boolean(panelOrigin()))
}

export async function coreFetch(path: string, method = "GET", body?: object) {
  const core = coreOrigin()
  const origin = panelOrigin()
  if (!core || !origin) return new Response(null, { status: 503 })

  const jar = await cookies()
  const cookie = jar.getAll().filter(item => sessionNames.has(item.name))
    .map(item => `${item.name}=${encodeURIComponent(item.value)}`).join("; ")
  const headers = new Headers({ Origin: origin })
  if (cookie && !["/v1/session/login", "/v1/session/signup"].includes(path)) headers.set("Cookie", cookie)
  if (body) headers.set("Content-Type", "application/json")
  try {
    return await fetch(new URL(path, core), {
      method, headers, body: body && JSON.stringify(body), cache: "no-store",
      redirect: "error", signal: AbortSignal.timeout(12_000),
    })
  } catch {
    return new Response(null, { status: 503 })
  }
}

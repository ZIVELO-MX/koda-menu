import { cookies } from "next/headers"

const sessionNames = new Set([
  "__Host-amplifygen3.session_token", "__Secure-amplifygen3.session_token",
  "amplifygen3.session_token",
])

export function directAuthEnabled() {
  return process.env.KODA_MENU_DIRECT_AUTH === "true" || Boolean(process.env.KODA_CORE_URL)
}

function configuredOrigin(value: string | undefined) {
  if (!value) return null
  try {
    const url = new URL(value)
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    if (!url.username && !url.password &&
        (url.protocol === "https:" || (loopback && url.protocol === "http:"))) return url.origin
  } catch {
    return null
  }
  return null
}

export function menuOrigin() {
  return configuredOrigin(process.env.KODA_MENU_ORIGIN)
}

export async function coreFetch(path: string, method = "GET", body?: object) {
  const core = configuredOrigin(process.env.KODA_CORE_URL)
  const origin = menuOrigin()
  if (!core || !origin) return new Response(null, { status: 503 })

  const jar = await cookies()
  const cookie = jar.getAll().filter(item => sessionNames.has(item.name))
    .map(item => `${item.name}=${encodeURIComponent(item.value)}`).join("; ")
  const headers = new Headers({ Origin: origin })
  if (cookie && path !== "/v1/session/login") headers.set("Cookie", cookie)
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

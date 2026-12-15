import { cookies } from "next/headers"

export const tokenCookie = "koda_menu_session"
export const stateCookie = "koda_menu_grant"

export function coreConfig() {
  const fidelity = process.env.KODA_FIDELITY_ORIGIN
  const menu = process.env.KODA_MENU_ORIGIN
  if (!fidelity || !menu) return null
  return { fidelity: new URL(fidelity).origin, menu: new URL(menu).origin }
}

export async function coreFetch(path: string, method = "GET") {
  const config = coreConfig()
  const token = (await cookies()).get(tokenCookie)?.value
  if (!config || !token) return new Response(null, { status: 401 })

  return fetch(new URL(path, config.fidelity), {
    method, cache: "no-store", redirect: "error",
    headers: { Authorization: `Bearer ${token}`, Origin: config.fidelity },
  }).catch(() => new Response(null, { status: 503 }))
}

import { demoMenuSlug, publicMenuUrl } from "./urls"

function configuredOrigin(value: string | undefined) {
  if (!value) return null
  const url = new URL(value)
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  if (url.href !== url.origin + "/" || (url.protocol !== "https:" && !(loopback && url.protocol === "http:"))) {
    throw new Error("Configura un origen HTTPS o un origen local HTTP, sin ruta.")
  }
  return url.origin
}

export function panelOrigin() {
  return configuredOrigin(process.env.KODA_MENU_PANEL_ORIGIN ?? process.env.KODA_MENU_ORIGIN)
}

export function publicOrigin() {
  return configuredOrigin(process.env.KODA_MENU_PUBLIC_ORIGIN)
}

export function coreOrigin() {
  return configuredOrigin(process.env.KODA_CORE_URL)
}

export function demoMenuUrl() {
  return publicMenuUrl(demoMenuSlug, publicOrigin() ?? "https://menu.holakoda.com")
}

import { demoMenuSlug, publicMenuUrl } from "./urls"

export const defaultPublicOrigin = "https://menu.holakoda.com"

function configuredOrigin(value: string | undefined, allowLocalNetwork = false) {
  if (!value) return null
  const url = new URL(value)
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  const privateNetwork = allowLocalNetwork && process.env.NODE_ENV === "development" &&
    /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)\d/.test(url.hostname) &&
    /^\d+(?:\.\d+){3}$/.test(url.hostname)
  if (url.href !== url.origin + "/" || (url.protocol !== "https:" && !((loopback || privateNetwork) && url.protocol === "http:"))) {
    throw new Error("Configura un origen HTTPS o un origen local HTTP, sin ruta.")
  }
  return url.origin
}

export function panelOrigin() {
  return configuredOrigin(process.env.KODA_MENU_PANEL_ORIGIN ?? process.env.KODA_MENU_ORIGIN)
}

export function publicOrigin() {
  return configuredOrigin(process.env.KODA_MENU_PUBLIC_ORIGIN, true)
}

export function coreOrigin() {
  return configuredOrigin(process.env.KODA_CORE_URL)
}

export function demoMenuUrl() {
  return publicMenuUrl(demoMenuSlug, publicOrigin() ?? defaultPublicOrigin)
}

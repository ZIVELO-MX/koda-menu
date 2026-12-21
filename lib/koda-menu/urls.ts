export const demoMenuSlug = "cafe-hola-koda"
export const demoBusinessId = "demo-cafe-el-patio"

export function publicMenuUrl(slug: string, origin?: string | null) {
  const path = `/m/${encodeURIComponent(slug)}`
  return origin ? new URL(path, origin).href : path
}

export const publicSlugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const reservedSlugs = new Set([
  demoMenuSlug, "cafe-el-patio", "demo-cafe-el-patio", "demo-digital", "demo-casa-maguey",
  "demo-pdf-continuo", "demo-pdf-horizontal", "demo-pdf-libro",
])

export function normalizePublicSlug(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 64).replace(/^-|-$/g, "")
}

export function isPublicSlug(value: string) {
  return value.length <= 64 && publicSlugPattern.test(value)
}

export function isReservedPublicSlug(value: string) {
  return reservedSlugs.has(value) || /^m-[a-f0-9]{32}$/.test(value)
}

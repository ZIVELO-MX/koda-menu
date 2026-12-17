export const demoMenuSlug = "cafe-hola-koda"
export const demoBusinessId = "demo-cafe-el-patio"

export function publicMenuUrl(slug: string, origin?: string | null) {
  const path = `/m/${encodeURIComponent(slug)}`
  return origin ? new URL(path, origin).href : path
}

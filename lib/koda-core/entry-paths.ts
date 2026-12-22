const businessId = /^[A-Za-z0-9_-]{1,120}$/

export function isBusinessId(value: unknown): value is string {
  return typeof value === "string" && businessId.test(value)
}

export function entryPath(path: "/" | "/login" | "/signup" | "/forgot-password", business?: string | null, auth?: string) {
  const params = new URLSearchParams()
  if (isBusinessId(business)) params.set("business", business)
  if (auth) params.set("auth", auth)
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

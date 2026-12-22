// Koda Core simulado para el modo local (`pnpm local:dev --core` sin Core, o
// `--core-mock`). Sigue el contrato del arranque local de Koda Core
// (koda-core/scripts/local-demo.mjs): las mismas cuentas demo, rutas y formas de
// respuesta, para que Menu y Fidelity puedan usar el mismo simulador en el 3100.
// No valida identidades reales: solo debe escuchar en loopback.
import { createServer } from "node:http"
import { randomBytes, randomUUID } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

const port = Number(process.env.PORT ?? 3100)
// Solo para las cuentas demo, igual que en Core.
const demoPassword = process.env.KODA_LOCAL_DEMO_PASSWORD || "Koda1234!"
const stateFile = process.env.STATE_FILE ?? "/data/state.json"
const cookieName = "amplifygen3.session_token"
const products = new Set(["fidelity", "menu"])
const version = 2

// Negocios y cuentas sembrados, como en Core.
const seededBusinesses = {
  "demo-negocio": { id: "demo-negocio", name: "Café Hola Koda", brandColor: "#ff6b35", logoUrl: null, category: "Café", iconName: "coffee", products: ["fidelity", "menu"] },
  "demo-onboarding": { id: "demo-onboarding", name: "Negocio Nuevo", brandColor: "#ff6b35", logoUrl: null, products: ["fidelity"] },
}
const accounts = [
  { email: "admin.demo@example.com", id: "local-demo-owner", name: "Administración Demo", businessId: "demo-negocio", role: "admin" },
  { email: "sellador.demo@example.com", id: "local-demo-member", name: "Sellador Demo", businessId: "demo-negocio", role: "member" },
  { email: "cliente.demo@example.com", id: "local-demo-customer", name: "Cliente Demo" },
  { email: "onboarding.demo@example.com", id: "local-demo-onboarding", name: "Onboarding Demo", businessId: "demo-onboarding", role: "admin" },
  { email: "alta.demo@example.com", id: "local-demo-signup", name: "Alta Demo" },
]
const aliases = { "negocio.demo@example.com": "admin.demo@example.com" }

function fresh() {
  return {
    version,
    businesses: structuredClone(seededBusinesses),
    memberships: Object.fromEntries(accounts.filter(account => account.businessId)
      .map(({ id, businessId, role }) => [id, { businessId, role }])),
  }
}
function load() {
  try {
    const saved = JSON.parse(readFileSync(stateFile, "utf8"))
    if (saved?.version === version) return saved
  } catch {}
  return fresh()
}
const state = load()
function save() {
  mkdirSync(dirname(stateFile), { recursive: true })
  writeFileSync(stateFile, JSON.stringify(state))
}
save()
const sessions = new Map()

// Al entrar, Onboarding vuelve a tener Menu pendiente y Alta pierde el negocio que creó.
function resetProfile(account) {
  if (account.email === "onboarding.demo@example.com") {
    const business = state.businesses["demo-onboarding"]
    if (business) business.products = business.products.filter(product => product !== "menu")
  }
  if (account.email === "alta.demo@example.com") {
    const membership = state.memberships[account.id]
    if (membership && !seededBusinesses[membership.businessId]) {
      const shared = Object.entries(state.memberships).some(([id, other]) => id !== account.id && other.businessId === membership.businessId)
      if (!shared) delete state.businesses[membership.businessId]
      delete state.memberships[account.id]
    }
  }
  save()
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "private, no-store", ...headers })
  response.end(body === undefined ? "" : JSON.stringify(body))
}

async function readJson(request) {
  let text = ""
  for await (const chunk of request) {
    text += chunk
    if (text.length > 1_200_000) return null
  }
  try { return JSON.parse(text || "{}") } catch { return null }
}

function token(request) {
  const match = (request.headers.cookie ?? "").match(/(?:^|;\s*)(?:__Host-|__Secure-)?amplifygen3\.session_token=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : undefined
}

const validName = value => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 80

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost")
  if (request.method === "GET" && pathname === "/health") return send(response, 200, { ok: true, mock: true })

  if (pathname.startsWith("/v1/session/")) {
    if (request.method !== "POST") return send(response, 405, { error: "METHOD_NOT_ALLOWED" })
    // Como el demo de Core: solo las identidades precargadas.
    if (pathname === "/v1/session/signup") return send(response, 403, { error: "SIGNUP_DISABLED" })
    if (pathname === "/v1/session/password-reset/request") return send(response, 202, { ok: true })
    if (pathname === "/v1/session/password-reset") return send(response, 400, { error: "INVALID_PASSWORD_RESET" })
    if (pathname === "/v1/session/logout") {
      const current = token(request)
      if (current) sessions.delete(current)
      return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` })
    }
    if (pathname === "/v1/session/login") {
      const body = await readJson(request)
      const typed = typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
      const account = accounts.find(candidate => candidate.email === (aliases[typed] ?? typed))
      if (!account || body?.password !== demoPassword) return send(response, 401, { error: "INVALID_CREDENTIALS" })
      resetProfile(account)
      const value = randomBytes(24).toString("hex")
      sessions.set(value, account)
      return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax` })
    }
    return send(response, 404, { error: "NOT_FOUND" })
  }

  const account = sessions.get(token(request))
  if (!account) return send(response, 401, { error: "SIGN_IN_REQUIRED" })
  const membership = state.memberships[account.id]
  const business = membership && state.businesses[membership.businessId]

  if (request.method === "POST" && pathname === "/v1/demo/reset") {
    resetProfile(account)
    return send(response, 200, { ok: true })
  }

  if (request.method === "GET" && pathname === "/v1/me") {
    return send(response, 200, {
      user: { id: account.id, email: account.email, name: account.name },
      businesses: business ? [{ id: business.id, name: business.name, role: membership.role, products: [...business.products].sort() }] : [],
    })
  }

  if (pathname === "/v1/businesses") {
    if (request.method !== "POST") return send(response, 405, { error: "METHOD_NOT_ALLOWED" })
    const body = await readJson(request)
    // Core devuelve la membresía existente si la cuenta ya tiene negocio.
    if (business) return send(response, 200, { id: business.id, role: membership.role })
    if (!validName(body?.name)) return send(response, 400, { error: "INVALID_NAME" })
    const created = {
      id: randomUUID(), name: body.name.trim(), brandColor: "#ff6b35", products: [],
      logoUrl: typeof body.logo === "string" && body.logo.startsWith("data:image/") ? body.logo : null,
      ...(typeof body.category === "string" && body.category && { category: body.category.slice(0, 80) }),
      ...(typeof body.iconName === "string" && body.iconName && { iconName: body.iconName.slice(0, 40) }),
    }
    state.businesses[created.id] = created
    state.memberships[account.id] = { businessId: created.id, role: "admin" }
    save()
    return send(response, 200, { id: created.id, role: "admin" })
  }

  const match = /^\/v1\/businesses\/([A-Za-z0-9_-]{1,120})(?:\/products\/([a-z]+))?$/.exec(pathname)
  if (!match) return send(response, 404, { error: "NOT_FOUND" })
  const [, businessId, product] = match
  if (product && !products.has(product)) return send(response, 404, { error: "NOT_FOUND" })
  if (request.method !== (product ? "PUT" : "GET")) return send(response, 405, { error: "METHOD_NOT_ALLOWED" })
  if (!business || business.id !== businessId) return send(response, 404, { error: "NOT_FOUND" })
  if (!product) {
    const { id, name, brandColor, logoUrl, category, iconName } = business
    return send(response, 200, { id, name, brandColor, logoUrl, ...(category && { category }), ...(iconName && { iconName }) })
  }
  if (membership.role !== "admin") return send(response, 403, { error: "FORBIDDEN" })
  business.products = [...new Set([...business.products, product])]
  save()
  return send(response, 200, { businessId, product, active: true })
}).listen(port, () => console.info(`Koda Core simulado en http://localhost:${port}`))

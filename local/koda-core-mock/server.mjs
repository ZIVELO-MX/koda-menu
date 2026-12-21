// Koda Core simulado para el modo local de Menu (`pnpm local:dev --core-mock`).
// Imita solo lo que usa Menu: registro, sesión, `/v1/me`, el alta y el perfil del
// negocio, y la activación de Menu. Confirma el correo al registrar, porque la
// confirmación sigue pendiente. No valida identidades reales: solo debe escuchar
// en loopback.
import { createServer } from "node:http"
import { createHash, randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"

const port = Number(process.env.PORT ?? 3101)
const demoPassword = process.env.KODA_MENU_LOCAL_DEMO_PASSWORD ?? ""
const stateFile = process.env.STATE_FILE ?? "/data/state.json"
const cookieName = "amplifygen3.session_token"
const hash = value => createHash("sha256").update(String(value)).digest("hex")

// Perfiles de prueba; deben coincidir con lib/koda-core/local-demo-profiles.ts.
const negocio = { id: "demo-negocio", name: "Café Hola Koda", category: "Café", iconName: "coffee", brandColor: "#ff6b35", logoUrl: null, products: ["menu"] }
const demos = [
  { email: "negocio.demo@example.com", name: "Negocio Demo", businessId: negocio.id },
  // Onboarding vuelve a empezar sin negocio cada vez que inicia sesión.
  { email: "onboarding.demo@example.com", name: "Onboarding Demo", businessId: null, reset: true },
]

function load() {
  try {
    const saved = JSON.parse(readFileSync(stateFile, "utf8"))
    if (saved?.accounts && saved?.businesses) return saved
  } catch {}
  return { accounts: {}, businesses: {} }
}
const state = load()
for (const demo of demos) state.accounts[demo.email] ??= { name: demo.name, businessId: demo.businessId }
state.businesses[negocio.id] ??= negocio
function save() {
  mkdirSync(dirname(stateFile), { recursive: true })
  writeFileSync(stateFile, JSON.stringify(state))
}
save()
const sessions = new Map()

function send(response, status, body, headers = {}) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers })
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

function startSession(response, email) {
  const value = randomBytes(24).toString("hex")
  sessions.set(value, email)
  return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax` })
}

const validEmail = value => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const validPassword = value => typeof value === "string" && value.length >= 8 && /[A-Z]/.test(value) && /[^A-Za-z0-9]/.test(value)
const validName = value => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 80

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost")
  if (request.method === "GET" && pathname === "/health") return send(response, 200, { ok: true, mock: true })

  if (request.method === "POST" && pathname === "/v1/session/signup") {
    const body = await readJson(request)
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
    if (!validName(body?.name) || !validEmail(email) || !validPassword(body?.password) || state.accounts[email]) {
      return send(response, 400, { error: "INVALID_SIGNUP" })
    }
    state.accounts[email] = { name: body.name.trim(), businessId: null, passwordHash: hash(body.password) }
    save()
    return send(response, 201, { ok: true })
  }

  if (request.method === "POST" && pathname === "/v1/session/login") {
    const body = await readJson(request)
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : ""
    const account = state.accounts[email]
    const demo = demos.find(item => item.email === email)
    const valid = account && (demo ? demoPassword && body?.password === demoPassword : account.passwordHash === hash(body?.password))
    if (!valid) return send(response, 401, { error: "INVALID_CREDENTIALS" })
    if (demo?.reset) {
      if (account.businessId) delete state.businesses[account.businessId]
      account.businessId = null
      save()
    }
    return startSession(response, email)
  }

  if (request.method === "POST" && pathname === "/v1/session/logout") {
    const current = token(request)
    if (current) sessions.delete(current)
    return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` })
  }

  const email = sessions.get(token(request))
  const account = email && state.accounts[email]
  if (!account) return send(response, 401, { error: "SIGN_IN_REQUIRED" })
  const business = account.businessId ? state.businesses[account.businessId] : undefined

  if (request.method === "GET" && pathname === "/v1/me") {
    return send(response, 200, {
      email, name: account.name,
      businesses: business ? [{ id: business.id, name: business.name, role: "admin", products: business.products }] : [],
    })
  }

  if (request.method === "POST" && pathname === "/v1/businesses") {
    const body = await readJson(request)
    if (business) return send(response, 409, { error: "BUSINESS_EXISTS" })
    if (!validName(body?.name)) return send(response, 400, { error: "INVALID_BUSINESS" })
    const created = {
      id: "biz-" + randomBytes(8).toString("hex"), name: body.name.trim(),
      category: typeof body.category === "string" ? body.category.slice(0, 80) : undefined,
      iconName: typeof body.iconName === "string" && body.iconName ? body.iconName.slice(0, 40) : undefined,
      brandColor: "#ff6b35", products: [],
      logoUrl: typeof body.logo === "string" && body.logo.startsWith("data:image/") ? body.logo : null,
    }
    if (validName(body.ownerName)) account.name = body.ownerName.trim().slice(0, 120)
    state.businesses[created.id] = created
    account.businessId = created.id
    save()
    return send(response, 201, { id: created.id, name: created.name })
  }

  const profile = pathname.match(/^\/v1\/businesses\/([A-Za-z0-9_-]{1,120})$/)
  if (request.method === "GET" && profile) {
    if (!business || profile[1] !== business.id) return send(response, 403, { error: "FORBIDDEN" })
    const { id, name, category, iconName, brandColor, logoUrl } = business
    return send(response, 200, { id, name, category, iconName, brandColor, logoUrl })
  }

  const activation = pathname.match(/^\/v1\/businesses\/([A-Za-z0-9_-]{1,120})\/products\/menu$/)
  if (request.method === "PUT" && activation) {
    if (!business || activation[1] !== business.id) return send(response, 403, { error: "FORBIDDEN" })
    business.products = [...new Set([...business.products, "menu"])]
    save()
    return send(response, 204)
  }
  return send(response, 404, { error: "NOT_FOUND" })
}).listen(port, () => console.info(`Koda Core simulado en http://localhost:${port}`))

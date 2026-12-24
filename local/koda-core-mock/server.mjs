// Koda Core simulado para el modo local (`pnpm local:dev --core` sin Core, o
// `--core-mock`). Imita el contrato v1 de Auth de Koda Core (docs/auth-contract.md
// en koda-core): sesión (login, logout, signup y recuperación de contraseña),
// `/v1/me`, alta y perfil del negocio, activación de productos y
// `/v1/demo/reset`. Debe coincidir con el simulador de Fidelity, porque el
// primero que ocupa el puerto 3100 sirve a las dos apps.
// Corre en Docker, solo en loopback, y guarda su estado en /data. No valida
// identidades reales.
//
// Los IDs de las cuentas demo son los subjects de Core (KODA_DEMO_SUBJECTS, el
// contenido de .local/core-demo-subjects.json de koda-core), para que Fidelity y
// Menu reconozcan a los mismos usuarios al pasar de Core al simulador. Sin Core,
// usa los de demo-subjects.json, los mismos que el simulador de Fidelity.
import { createServer } from "node:http"
import { createHash, randomBytes } from "node:crypto"
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs"
import { dirname } from "node:path"
import { authPolicy, teamReply } from "./team.mjs"

const port = Number(process.env.PORT ?? 3100)
// Solo para las cuentas demo, igual que en Core.
const demoPassword = process.env.KODA_LOCAL_DEMO_PASSWORD || "Koda1234!"
const signupToken = process.env.KODA_FIDELITY_SIGNUP_TOKEN || "local-koda-fidelity-signup-token-sin-valor-real"
const menuOrigin = process.env.KODA_MENU_ORIGIN ?? "http://localhost:3001"
const stateFile = process.env.STATE_FILE ?? "/data/state.json"
const subjects = JSON.parse(process.env.KODA_DEMO_SUBJECTS
  || readFileSync(new URL("./demo-subjects.json", import.meta.url), "utf8"))
const cookieName = "amplifygen3.session_token"
const products = new Set(["fidelity", "menu"])
const sessionPaths = new Set(["/v1/session/login", "/v1/session/logout", "/v1/session/signup", "/v1/session/password-reset/request", "/v1/session/password-reset", "/v1/session/verification-email"])
const hash = value => createHash("sha256").update(String(value)).digest("hex")
const newId = prefix => `${prefix}-${randomBytes(8).toString("hex")}`

// Como el Core local independiente: los POST de sesión, las escrituras de
// negocio y el reinicio demo exigen un Origin HTTP exacto de loopback, en
// cualquier puerto (Fidelity en el 3000, Menu en el 3001 u otro).
const loopback = new Set(["localhost", "127.0.0.1", "[::1]"])
function trustedOrigin(value) {
  try {
    const url = new URL(value)
    return url.protocol === "http:" && loopback.has(url.hostname) && url.origin === value
  } catch {
    return false
  }
}

// Negocios y cuentas sembrados, como en Core.
const demoBusinesses = {
  "demo-negocio": { id: "demo-negocio", name: "Café Hola Koda", category: "Café", iconName: "coffee", brandColor: "#ff6b35", logoUrl: null, products: ["fidelity", "menu"] },
  "demo-onboarding": { id: "demo-onboarding", name: "Negocio Nuevo", category: null, iconName: null, brandColor: "#ff6b35", logoUrl: null, products: ["fidelity"] },
}
const demos = {
  "admin.demo@example.com": { id: subjects["admin.demo@example.com"], name: "Administración Demo", membership: { businessId: "demo-negocio", role: "admin" } },
  "sellador.demo@example.com": { id: subjects["sellador.demo@example.com"], name: "Sellador Demo", membership: { businessId: "demo-negocio", role: "member" } },
  "cliente.demo@example.com": { id: subjects["cliente.demo@example.com"], name: "Cliente Demo", membership: null },
  "onboarding.demo@example.com": { id: subjects["onboarding.demo@example.com"], name: "Onboarding Demo", membership: { businessId: "demo-onboarding", role: "admin" } },
  "alta.demo@example.com": { id: subjects["alta.demo@example.com"], name: "Alta Demo", membership: null },
}
// Menu llama Negocio al administrador; es la misma cuenta.
const aliases = { "negocio.demo@example.com": "admin.demo@example.com" }
const canonical = email => aliases[email] ?? email

function load() {
  try {
    const saved = JSON.parse(readFileSync(stateFile, "utf8"))
    // Un estado de una versión anterior del simulador no tiene `accounts`.
    if (saved?.accounts && saved?.businesses) return { sessions: {}, resets: {}, ...saved }
  } catch {}
  return { accounts: {}, businesses: {}, sessions: {}, resets: {} }
}
const state = load()
for (const [id, business] of Object.entries(demoBusinesses)) state.businesses[id] ??= structuredClone(business)
for (const [email, demo] of Object.entries(demos)) {
  if (!demo.id) throw new Error(`Falta el subject de ${email}`)
  state.accounts[email] ??= { ...structuredClone(demo), passwordHash: null }
  // Los subjects cambian si Core recrea su directorio.
  state.accounts[email].id = demo.id
  state.accounts[email].demo = true
  // Negocio empieza sin verificar para probar el botón de Configuración.
  state.accounts[email].emailVerified ??= email !== "admin.demo@example.com"
}
function save() {
  mkdirSync(dirname(stateFile), { recursive: true })
  writeFileSync(`${stateFile}.tmp`, JSON.stringify(state))
  renameSync(`${stateFile}.tmp`, stateFile)
}
save()

// Igual que Core: Onboarding conserva demo-onboarding y Fidelity, y vuelve a
// tener Menu sin activar. Alta nueva pierde el negocio que creó, siempre que
// nadie más pertenezca a él.
function resetDemo(email) {
  const account = state.accounts[email]
  if (email === "onboarding.demo@example.com") {
    account.membership = { businessId: "demo-onboarding", role: "admin" }
    const business = state.businesses["demo-onboarding"]
    business.products = business.products.filter(product => product !== "menu")
  }
  if (email === "alta.demo@example.com") {
    const businessId = account.membership?.role === "admin" ? account.membership.businessId : undefined
    const shared = Object.entries(state.accounts).some(([other, item]) => other !== email && item.membership?.businessId === businessId)
    if (businessId && !demoBusinesses[businessId] && !shared) delete state.businesses[businessId]
    account.membership = null
  }
  save()
}

function send(response, status, body, headers = {}) {
  response.writeHead(status, { ...(body === undefined ? {} : { "Content-Type": "application/json" }), "Cache-Control": "private, no-store", ...headers })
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

function sessionToken(request) {
  const match = (request.headers.cookie ?? "").match(/(?:^|;\s*)(?:__Host-|__Secure-)?amplifygen3\.session_token=([^;]+)/)
  return match ? decodeURIComponent(match[1]) : undefined
}

function startSession(response, email) {
  const value = randomBytes(24).toString("hex")
  state.sessions[value] = email
  save()
  return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax` })
}

const validEmail = value => typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
const validPassword = value => typeof value === "string" && value.length >= 8 && /[A-Z]/.test(value) && /[^A-Za-z0-9]/.test(value)
const validName = value => typeof value === "string" && value.trim().length > 0 && value.trim().length <= 80
const normalized = value => typeof value === "string" ? canonical(value.trim().toLowerCase()) : ""

function absoluteUrl(value) {
  try {
    const url = new URL(value)
    return ["http:", "https:"].includes(url.protocol) ? url : undefined
  } catch {
    return undefined
  }
}

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? "/", "http://localhost")
  if (request.method === "GET" && pathname === "/health") return send(response, 200, { ok: true, mock: true })
  if (request.method === "GET" && pathname === "/v1/auth-policy") return send(response, 200, authPolicy)
  if (/^\/v1\/(?:invitations\/|businesses\/[^/]+\/(?:members|invitations)(?:\/|$))/.test(pathname)) {
    const email = state.sessions[sessionToken(request)]
    const reply = teamReply({
      method: request.method, pathname, trusted: trustedOrigin(request.headers.origin), email, account: email && state.accounts[email],
      body: ["POST", "PUT"].includes(request.method) ? await readJson(request) : null, state, save,
    })
    return reply ? send(response, reply.status, reply.body) : send(response, 404, { error: "NOT_FOUND" })
  }
  // Como Core: las rutas de sesión solo admiten POST, y eso se revisa antes que el origen.
  if (sessionPaths.has(pathname) && request.method !== "POST") return send(response, 405, { error: "METHOD_NOT_ALLOWED" })
  const origin = request.headers.origin
  if (sessionPaths.has(pathname) && !trustedOrigin(origin)) return send(response, 403, { error: "FORBIDDEN" })

  if (request.method === "POST" && pathname === "/v1/session/signup") {
    const body = await readJson(request)
    const email = normalized(body?.email)
    if (!validName(body?.name) || !validEmail(email) || !validPassword(body?.password)) {
      return send(response, 400, { error: "INVALID_SIGNUP" })
    }
    // Como Core, la respuesta no revela si la cuenta existe. Solo el servidor de
    // Fidelity, con su credencial, recibe `created`.
    const created = !state.accounts[email]
    const trusted = Boolean(signupToken) && request.headers.authorization === `Bearer ${signupToken}`
    const reply = { ok: true, ...(trusted && { created }) }
    if (!created) {
      const recovery = origin === menuOrigin ? "/forgot-password" : "/login?recover=true"
      console.info(`Ya tienes una cuenta de Koda con ${email}: ${origin}/login · ${origin}${recovery}`)
      return send(response, 202, reply)
    }
    // Sin correo, la verificación se da por hecha. Como Core, no inicia sesión.
    state.accounts[email] = { id: newId("user"), name: body.name.trim(), passwordHash: hash(body.password), membership: null }
    save()
    return send(response, 202, reply)
  }

  if (request.method === "POST" && pathname === "/v1/session/login") {
    const body = await readJson(request)
    const email = normalized(body?.email)
    const account = state.accounts[email]
    const valid = account && (account.passwordHash
      ? account.passwordHash === hash(body?.password)
      : account.demo && body?.password === demoPassword)
    if (!valid) return send(response, 401, { error: "INVALID_CREDENTIALS" })
    if (account.demo) resetDemo(email)
    return startSession(response, email)
  }

  if (request.method === "POST" && pathname === "/v1/session/logout") {
    const token = sessionToken(request)
    if (token && state.sessions[token]) {
      delete state.sessions[token]
      save()
    }
    return send(response, 200, { ok: true }, { "Set-Cookie": `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` })
  }

  // Sin correo, el simulador escribe en su registro el enlace con un token de
  // prueba de un solo uso que vence en una hora. Solo acepta un destino del
  // mismo origen que la solicitud, como Core.
  if (request.method === "POST" && pathname === "/v1/session/password-reset/request") {
    const body = await readJson(request)
    const email = normalized(body?.email)
    const destination = absoluteUrl(body?.redirectTo)
    if (!validEmail(email) || !destination || destination.origin !== origin) {
      return send(response, 400, { error: "INVALID_PASSWORD_RESET_REQUEST" })
    }
    if (state.accounts[email]) {
      const value = randomBytes(24).toString("hex")
      state.resets[value] = { email, until: Date.now() + 60 * 60_000 }
      save()
      destination.searchParams.set("token", value)
      console.info(`Cambio de contraseña de ${email}: ${destination.href}`)
    }
    return send(response, 202, { ok: true })
  }

  if (request.method === "POST" && pathname === "/v1/session/password-reset") {
    const body = await readJson(request)
    const reset = typeof body?.token === "string" ? state.resets[body.token] : undefined
    if (!reset || reset.until < Date.now() || !validPassword(body?.newPassword)) {
      return send(response, 400, { error: "INVALID_PASSWORD_RESET" })
    }
    delete state.resets[body.token]
    state.accounts[reset.email].passwordHash = hash(body.newPassword)
    // El producto vuelve a pedir el inicio de sesión.
    for (const [value, owner] of Object.entries(state.sessions)) if (owner === reset.email) delete state.sessions[value]
    save()
    return send(response, 200, { ok: true })
  }

  // Como Core, la ruta y el método se revisan antes que el origen y la sesión:
  // fuera de /v1/me y /v1/businesses/{id}[/products/{producto}] responde 404,
  // y con otro método, 405. Crear negocio y el reinicio demo solo existen como POST.
  const demoReset = request.method === "POST" && pathname === "/v1/demo/reset"
  const createsBusiness = request.method === "POST" && pathname === "/v1/businesses"
  const logoUpload = /^\/v1\/businesses\/([A-Za-z0-9_-]{1,120})\/logo-upload$/.exec(pathname)
  const match = /^\/v1\/businesses\/([A-Za-z0-9_-]{1,120})(?:\/products\/([a-z]+))?$/.exec(pathname)
  const [, businessId, product] = match ?? logoUpload ?? []
  const verifiesEmail = pathname === "/v1/session/verification-email"
  if (!demoReset && !createsBusiness && !verifiesEmail) {
    if (pathname !== "/v1/me" && !match && !logoUpload) return send(response, 404, { error: "NOT_FOUND" })
    if (product && !products.has(product)) return send(response, 404, { error: "NOT_FOUND" })
    if (request.method !== (logoUpload ? "POST" : product ? "PUT" : "GET")) return send(response, 405, { error: "METHOD_NOT_ALLOWED" })
  }
  if ((demoReset || createsBusiness || product || logoUpload) && !trustedOrigin(origin)) return send(response, 403, { error: "FORBIDDEN" })

  const email = state.sessions[sessionToken(request)]
  const account = email && state.accounts[email]
  if (!account) return send(response, 401, { error: "SIGN_IN_REQUIRED" })
  const membership = account.membership
  const business = membership ? state.businesses[membership.businessId] : undefined

  // Sin correo, el simulador da por abierto el enlace: al recargar ya aparece verificado.
  if (verifiesEmail) {
    if (account.emailVerified !== false) return send(response, 409, { error: "ALREADY_VERIFIED" })
    account.emailVerified = true
    save()
    return send(response, 202, { ok: true })
  }

  if (demoReset) {
    if (account.demo) resetDemo(email)
    return send(response, 204)
  }

  if (pathname === "/v1/me") {
    return send(response, 200, {
      user: { id: account.id, email, name: account.name ?? null, emailVerified: account.emailVerified !== false },
      businesses: business ? [{ id: business.id, name: business.name, role: membership.role, products: [...business.products].sort() }] : [],
    })
  }

  if (createsBusiness) {
    const body = await readJson(request)
    // Si la cuenta ya tiene negocio, Core devuelve su membresía.
    if (business) return send(response, 200, { id: business.id, role: membership.role })
    if (!validName(body?.name)) return send(response, 400, { error: "INVALID_NAME" })
    const created = {
      id: newId("biz"), name: body.name.trim(),
      category: typeof body.category === "string" && body.category ? body.category.slice(0, 80) : null,
      iconName: typeof body.iconName === "string" && body.iconName ? body.iconName.slice(0, 40) : null,
      brandColor: "#ff6b35", products: [], hasUploadedLogo: body.hasUploadedLogo === true,
      logoUrl: typeof body.logo === "string" && body.logo.startsWith("data:image/") ? body.logo : null,
    }
    if (validName(body.ownerName)) account.name = body.ownerName.trim().slice(0, 120)
    state.businesses[created.id] = created
    account.membership = { businessId: created.id, role: "admin" }
    save()
    return send(response, 200, { id: created.id, role: "admin" })
  }

  if (!business || business.id !== businessId) return send(response, 404, { error: "NOT_FOUND" })
  if (logoUpload) {
    const firstUpload = !business.hasUploadedLogo && !business.logoUrl
    business.hasUploadedLogo = true
    save()
    return send(response, 200, { firstUpload, hasUploadedLogo: true })
  }
  if (!product) {
    const { id, name, brandColor, logoUrl, category, iconName } = business
    return send(response, 200, { id, name, brandColor, logoUrl, hasUploadedLogo: Boolean(business.hasUploadedLogo || logoUrl), ...(category && { category }), ...(iconName && { iconName }) })
  }
  if (membership.role !== "admin") return send(response, 403, { error: "FORBIDDEN" })
  business.products = [...new Set([...business.products, product])]
  save()
  return send(response, 200, { businessId, product, active: true })
// En Docker, local-dev publica el puerto solo en loopback y define HOST.
}).listen(port, process.env.HOST ?? "127.0.0.1", () => console.info(`Koda Core simulado en http://localhost:${port}`))

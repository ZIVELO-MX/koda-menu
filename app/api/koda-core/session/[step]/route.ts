import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"
import { localDemoEnabled, localDemoPassword, prepareLocalDemo } from "@/lib/koda-core/local-demo"
import { isLocalDemoProfile, localDemoProfiles } from "@/lib/koda-core/local-demo-profiles"
import { panelOrigin } from "@/lib/koda-menu/origins"
import { entryPath, isBusinessId } from "@/lib/koda-core/entry-paths"

async function readText(request: Request, limit: number) {
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let size = 0
  let text = ""
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > limit) {
      await reader.cancel()
      return null
    }
    text += decoder.decode(value, { stream: true })
  }
  return text + decoder.decode()
}

async function readForm(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return null
  const text = await readText(request, 16_384)
  return text === null ? null : new URLSearchParams(text)
}

const optionalText = (value: unknown, max: number) => typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined

// Datos del paso «Tu negocio» del onboarding. El logo llega como imagen WebP
// reducida en el navegador (hasta ~1 MB en data URL).
async function readBusiness(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) return null
  const text = await readText(request, 1_100_000)
  const body = text === null ? null : JSON.parse(text) as Record<string, unknown>
  const name = optionalText(body?.name, 81)
  const category = optionalText(body?.category, 80)
  if (!name || name.length > 80 || !category) return null
  const logo = optionalText(body?.logo, 1_000_000)
  return {
    name, category, ownerName: optionalText(body?.ownerName, 120),
    iconName: optionalText(body?.iconName, 40),
    hasUploadedLogo: body?.hasUploadedLogo === true,
    logo: logo?.startsWith("data:image/webp;base64,") ? logo : undefined,
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ step: string }> }) {
  const origin = panelOrigin()
  if (!directAuthEnabled() || !origin) return new Response(null, { status: 404 })
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 })
  const { step } = await params
  const headers = new Headers({ "Cache-Control": "private, no-store" })
  let destination: string

  if (step === "demo") {
    // Solo en el modo local: entra con un perfil de prueba del Core simulado.
    if (!localDemoEnabled(request.headers.get("host"))) return new Response(null, { status: 404, headers })
    const form = await readForm(request).catch(() => null)
    const profile = form?.get("profile")
    if (!isLocalDemoProfile(profile) || (process.env.KODA_LOCAL_SHARED_CORE !== "true" && profile !== "negocio" && profile !== "onboarding")) return new Response(null, { status: 400, headers })
    await coreFetch("/v1/session/logout", "POST")
    const reply = await coreFetch("/v1/session/login", "POST", { email: localDemoProfiles[profile].email, password: localDemoPassword() })
    for (const cookie of reply.headers.getSetCookie()) headers.append("Set-Cookie", cookie)
    if (reply.ok) await prepareLocalDemo(profile)
    destination = reply.ok ? "/" : entryPath("/login", null, "unavailable")
  } else if (step === "login" || step === "logout") {
    const form = step === "login" ? await readForm(request).catch(() => null) : null
    if (step === "login" && !form) return new Response(null, { status: 400 })
    const reply = await coreFetch(`/v1/session/${step}`, "POST", form ? {
      email: form.get("email"), password: form.get("password"),
    } : undefined)
    for (const cookie of reply.headers.getSetCookie()) headers.append("Set-Cookie", cookie)
    const invalid = step === "login" && [400, 401].includes(reply.status)
    // Core solo lo responde con la contraseña correcta.
    const verify = step === "login" && reply.status === 403 && (await reply.json().catch(() => null))?.error === "VERIFY_EMAIL"
    const error = reply.ok ? undefined : invalid ? "invalid" : verify ? "verify" : reply.status === 429 ? "retry" : "unavailable"
    destination = entryPath(step === "login" && reply.ok ? "/" : "/login", form?.get("business"), error)
  } else if (step === "business") {
    // Lo llama el paso «Tu negocio» del onboarding y responde sin redirigir.
    const business = await readBusiness(request).catch(() => null)
    if (!business) return new Response(null, { status: 400, headers })
    const reply = await coreFetch("/v1/businesses", "POST", business)
    return new Response(null, { status: reply.ok ? 201 : reply.status === 401 || reply.status === 403 ? reply.status : 502, headers })
  } else if (step === "signup") {
    const form = await readForm(request).catch(() => null)
    if (!form) return new Response(null, { status: 400 })
    // Como en Fidelity, el registro no pide nombre: Core recibe la parte local del
    // correo, y el nombre real se captura después en «Tu negocio».
    const email = form.get("email")?.trim() ?? ""
    const name = email.split("@")[0].slice(0, 80)
    if (!name.trim() || form.get("password") !== form.get("confirm")) {
      destination = entryPath("/signup", null, "invalid")
    } else {
      const credentials = { email, password: form.get("password") }
      const reply = await coreFetch("/v1/session/signup", "POST", { name, ...credentials })
      // El demo heredado de Core (`npm run demo`) solo usa cuentas precargadas.
      if (reply.status === 403 && (await reply.json().catch(() => null))?.error === "SIGNUP_DISABLED") {
        destination = entryPath("/login", null, "demo-signup")
      } else {
        // Core responde 202 sin cookie, exista o no la cuenta. Si ya existía, le
        // escribe cómo entrar. La persona entra desde /login; si el directorio
        // exige confirmar el correo, lo hace antes.
        destination = reply.ok ? entryPath("/login", null, "signup")
          : entryPath("/signup", null, reply.status === 429 ? "retry" : reply.status === 400 ? "invalid" : "unavailable")
      }
    }
  } else if (step === "password-reset-request") {
    // Core envía el correo con un enlace a /reset-password de este panel; esa URL
    // tiene que estar en KODA_PASSWORD_RESET_REDIRECTS de Core.
    const form = await readForm(request).catch(() => null)
    if (!form) return new Response(null, { status: 400 })
    const email = form.get("email")?.trim() ?? ""
    const reply = await coreFetch("/v1/session/password-reset/request", "POST", {
      email, redirectTo: new URL("/reset-password", origin).href,
    })
    // Core responde igual exista o no la cuenta. El formulario pide JSON para confirmar
    // en la misma pantalla con el correo escrito, sin ponerlo en la URL.
    if (request.headers.get("accept") === "application/json") {
      return new Response(null, { status: reply.ok ? 204 : [400, 429].includes(reply.status) ? reply.status : 502, headers })
    }
    destination = entryPath("/forgot-password", null,
      reply.ok ? "sent" : reply.status === 429 ? "retry" : reply.status === 400 ? "invalid" : "unavailable")
  } else if (step === "password-reset") {
    const form = await readForm(request).catch(() => null)
    if (!form) return new Response(null, { status: 400 })
    const token = form.get("token") ?? ""
    const newPassword = form.get("password") ?? ""
    if (!token || newPassword !== form.get("confirm")) {
      destination = entryPath("/forgot-password", null, "expired")
    } else {
      const reply = await coreFetch("/v1/session/password-reset", "POST", { token, newPassword })
      // Core cierra las sesiones de la cuenta: hay que volver a entrar con la contraseña nueva.
      destination = reply.ok ? entryPath("/login", null, "password-changed")
        : entryPath("/forgot-password", null, reply.status === 400 ? "expired" : reply.status === 429 ? "retry" : "unavailable")
    }
  } else if (step === "verification-email") {
    // Core toma el destinatario de la sesión y el enlace vuelve a /login de este panel.
    const reply = await coreFetch("/v1/session/verification-email", "POST")
    return new Response(null, { status: reply.status, headers })
  } else if (step === "logo-upload") {
    const form = await readForm(request).catch(() => null)
    const id = form?.get("business")
    if (!isBusinessId(id)) return new Response(null, { status: 400, headers })
    const reply = await coreFetch(`/v1/businesses/${id}/logo-upload`, "POST")
    if (!reply.ok) return new Response(null, { status: reply.status, headers })
    return Response.json(await reply.json(), { headers })
  } else if (step === "activate") {
    const form = await readForm(request).catch(() => null)
    const id = form?.get("business")
    if (!isBusinessId(id)) return new Response(null, { status: 400 })
    const account = await coreFetch("/v1/me")
    const wantsJson = request.headers.get("accept") === "application/json"
    if (!account.ok) {
      return new Response(null, {
        status: wantsJson ? account.status : 303,
        headers: wantsJson ? headers : { Location: new URL(entryPath(account.status === 401 ? "/login" : "/", null, "unavailable"), origin).href },
      })
    }
    const { businesses }: { businesses: { id: string; role: string }[] } = await account.json()
    if (businesses.length !== 1 || businesses[0].id !== id || businesses[0].role !== "admin") {
      return new Response(null, { status: 403, headers })
    }
    const reply = await coreFetch(`/v1/businesses/${id}/products/menu`, "PUT")
    if (wantsJson) return new Response(null, { status: reply.ok ? 204 : reply.status, headers })
    destination = reply.status === 401 ? entryPath("/login", id) : entryPath("/", id, reply.ok ? undefined : "unavailable")
  } else {
    return new Response(null, { status: 404 })
  }
  headers.set("Location", new URL(destination, origin).href)
  return new Response(null, { status: 303, headers })
}

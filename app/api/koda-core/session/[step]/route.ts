import { createHash, randomBytes } from "node:crypto"
import { NextRequest, NextResponse } from "next/server"
import { coreConfig, coreFetch, stateCookie, tokenCookie } from "@/lib/koda-core/session"

type Context = { params: Promise<{ step: string }> }
const nonce = () => randomBytes(32).toString("base64url")

function redirect(url: URL) {
  const response = NextResponse.redirect(url, 303)
  response.headers.set("Cache-Control", "no-store")
  response.headers.set("Referrer-Policy", "no-referrer")
  return response
}

export async function GET(request: NextRequest, { params }: Context) {
  const config = coreConfig()
  if (!config) return new Response(null, { status: 404 })
  const { step } = await params
  const secure = config.menu.startsWith("https:")
  const options = { httpOnly: true, secure, sameSite: "lax" as const, path: "/" }

  if (step === "start") {
    const state = nonce()
    const verifier = nonce()
    const destination = new URL("/v1/menu-session", config.fidelity)
    destination.searchParams.set("state", state)
    destination.searchParams.set("challenge", createHash("sha256").update(verifier).digest("base64url"))
    const response = redirect(destination)
    response.cookies.set(stateCookie, `${state}.${verifier}`, { ...options, maxAge: 300 })
    return response
  }

  if (step !== "callback") return new Response(null, { status: 404 })
  const [state, verifier] = request.cookies.get(stateCookie)?.value.split(".") ?? []
  const code = request.nextUrl.searchParams.get("code")
  const validState = state && verifier && request.nextUrl.searchParams.get("state") === state
  const destination = new URL("/koda-menu", config.menu)
  let token: string | undefined
  let maxAge = 0
  if (validState && code) {
    try {
      const exchange = await fetch(new URL("/v1/menu-session", config.fidelity), {
        method: "POST", cache: "no-store", redirect: "error",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, verifier }),
      })
      if (exchange.ok) ({ token, maxAge } = await exchange.json())
    } catch {
      // The access page displays a recoverable support message.
    }
  }
  if (!token) {
    destination.searchParams.set("core", validState && request.nextUrl.searchParams.get("error") === "sign_in_required"
      ? "sign_in_required" : "unavailable")
  }
  const response = redirect(destination)
  response.cookies.set(stateCookie, "", { ...options, maxAge: 0 })
  if (token && /^[A-Za-z0-9_-]{43}$/.test(token) && maxAge > 0) {
    response.cookies.set(tokenCookie, token, { ...options, maxAge: Math.min(900, maxAge) })
  }
  return response
}

export async function POST(request: NextRequest, { params }: Context) {
  const config = coreConfig()
  if (!config || (await params).step !== "activate") return new Response(null, { status: 404 })
  if (request.headers.get("Origin") !== config.menu) return new Response(null, { status: 403 })
  const data = await request.formData()
  const id = data.get("business")
  if (typeof id !== "string" || !/^[A-Za-z0-9_-]{1,120}$/.test(id)) {
    return new Response(null, { status: 400 })
  }
  const result = await coreFetch(`/v1/businesses/${id}/products/menu`, "PUT")
  const destination = new URL("/koda-menu", config.menu)
  if (result.ok) destination.searchParams.set("business", id)
  else destination.searchParams.set("core", result.status === 401 ? "sign_in_required" : "unavailable")
  return redirect(destination)
}

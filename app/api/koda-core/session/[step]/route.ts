import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"
import { panelOrigin } from "@/lib/koda-menu/origins"

const businessId = /^[A-Za-z0-9_-]{1,120}$/

async function readForm(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) return null
  const reader = request.body?.getReader()
  if (!reader) return null
  const decoder = new TextDecoder()
  let size = 0
  let text = ""
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 16_384) {
      await reader.cancel()
      return null
    }
    text += decoder.decode(value, { stream: true })
  }
  return new URLSearchParams(text + decoder.decode())
}

export async function POST(request: Request, { params }: { params: Promise<{ step: string }> }) {
  const origin = panelOrigin()
  if (!directAuthEnabled() || !origin) return new Response(null, { status: 404 })
  if (request.headers.get("origin") !== origin) return new Response(null, { status: 403 })
  const { step } = await params
  const destination = new URL(process.env.KODA_MENU_PANEL_ORIGIN ? "/" : "/koda-menu", origin)
  const headers = new Headers({ "Cache-Control": "private, no-store" })

  if (step === "login" || step === "logout") {
    const form = step === "login" ? await readForm(request).catch(() => null) : null
    if (step === "login" && !form) return new Response(null, { status: 400 })
    const reply = await coreFetch(`/v1/session/${step}`, "POST", form ? {
      email: form.get("email"), password: form.get("password"),
    } : undefined)
    for (const cookie of reply.headers.getSetCookie()) headers.append("Set-Cookie", cookie)
    if (!reply.ok) {
      const invalid = step === "login" && [400, 401].includes(reply.status)
      destination.searchParams.set("auth", invalid ? "invalid" : reply.status === 429 ? "retry" : "unavailable")
    }
  } else if (step === "activate") {
    const form = await readForm(request).catch(() => null)
    const id = form?.get("business")
    if (!id || !businessId.test(id)) return new Response(null, { status: 400 })
    const reply = await coreFetch(`/v1/businesses/${id}/products/menu`, "PUT")
    destination.searchParams.set("business", id)
    if (!reply.ok && reply.status !== 401) destination.searchParams.set("auth", "unavailable")
  } else {
    return new Response(null, { status: 404 })
  }
  headers.set("Location", destination.href)
  return new Response(null, { status: 303, headers })
}

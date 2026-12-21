import { randomUUID } from "node:crypto"
import { stat } from "node:fs/promises"
import path from "node:path"
import { loadExamplePublication } from "@/lib/koda-menu/examples"
import type { PdfPublication } from "@/lib/koda-menu/managed-publication"
import { panelOrigin } from "@/lib/koda-menu/origins"
import { PublicationConflict, publicationSlug, publicationStore, readPublication, writePublication } from "@/lib/koda-menu/publication-store"
import { demoMenuSlug } from "@/lib/koda-menu/urls"
import { coreFetch } from "@/lib/koda-core/server"
import { localDemoEnabled } from "@/lib/koda-core/local-demo"
import { localDemoEvents } from "@/lib/koda-core/local-demo-events"
import { localDemoProfiles } from "@/lib/koda-core/local-demo-profiles"

const noStore = { "Cache-Control": "no-store" }
const businessId = localDemoProfiles.negocio.businessId
// Las dos versiones del PDF que alterna «Cambiar la carta».
const versions = ["cafe-hola-koda.pdf", "cafe-el-patio.pdf"]

/** Simula un evento sobre la carta del perfil Negocio. Solo existe en el modo local. */
export async function POST(request: Request) {
  const error = (message: string, status: number) => Response.json({ error: message }, { status, headers: noStore })
  if (!localDemoEnabled(request.headers.get("host"))) return new Response(null, { status: 404, headers: noStore })
  if (request.headers.get("origin") !== panelOrigin()) return error("Origen no autorizado.", 403)
  const store = publicationStore()
  if (!store || !("directory" in store)) return error("Los eventos usan el almacenamiento local de Menu.", 503)

  const body = await request.json().catch(() => null)
  const event = localDemoEvents.find(({ id }) => id === body?.event)
  if (!event) return error("Selecciona un evento válido.", 400)

  // Igual que la publicación: solo el administrador del negocio de demo.
  const reply = await coreFetch("/v1/me")
  if (!reply.ok) return error(reply.status === 401 ? "Inicia sesión con el perfil Negocio." : "Core no está disponible.", reply.status === 401 ? 401 : 502)
  const { businesses }: { businesses: { id: string; role: string }[] } = await reply.json()
  if (businesses.length !== 1 || businesses[0].id !== businessId || businesses[0].role !== "admin") {
    return error("Los eventos son para el administrador de Café Hola Koda.", 403)
  }

  const slug = publicationSlug(businessId)
  const current = await readPublication(store, slug)
  if (!current) return error("Elige Negocio en Demos para preparar su carta.", 409)
  let menu: PdfPublication
  if (event.id === "reset") {
    const example = await loadExamplePublication(demoMenuSlug)
    if (!example || example.format === "digital") return error("No se encontró la carta de ejemplo.", 500)
    menu = example
  } else {
    const shown = "url" in current.record.menu.pdf ? current.record.menu.pdf.name : ""
    const name = versions.find(file => file !== shown) ?? versions[0]
    const { size } = await stat(path.join(process.cwd(), "public", "koda-menu", name))
    menu = { ...current.record.menu, pdf: { name, url: `/koda-menu/${name}`, bytes: size } }
  }
  try {
    // Misma liga y mismo QR: solo cambia la versión, como al publicar desde el panel.
    await writePublication(store, { ...current.record, paused: event.id === "reset" ? false : current.record.paused, version: randomUUID(), menu }, current.tag)
  } catch (cause) {
    if (cause instanceof PublicationConflict) return error(cause.message, 409)
    throw cause
  }
  return Response.json({ message: event.id === "reset" ? "Carta restablecida." : `Evento aplicado: ahora se muestra ${menu.pdf.name}.` }, { headers: noStore })
}

import { randomUUID } from "node:crypto"
import { z } from "zod"
import { coreFetch, directAuthEnabled } from "@/lib/koda-core/server"
import { panelOrigin } from "@/lib/koda-menu/origins"
import { MAX_PAGE_IMAGE_SIZE, MAX_PAGE_TEXT, MAX_PDF_PAGES, pdfPublicationSchema } from "@/lib/koda-menu/model"
import { InvalidPublication, storePublicationMedia } from "@/lib/koda-menu/publication-media"
import { createUpload, PublicationConflict, PublicSlugConflict, publicationSlug, publicationStore, readPublication, reservePublicSlug, writePublication } from "@/lib/koda-menu/publication-store"

import { isPublicSlug } from "@/lib/koda-menu/urls"

const uploadedPdfSchema = z.object({ name: z.string().max(255), uploadId: z.uuid() })
const publicationInputSchema = pdfPublicationSchema.extend({
  pdf: z.union([uploadedPdfSchema, pdfPublicationSchema.shape.pdf]),
})

const pageText = z.string().max(MAX_PAGE_TEXT)
const pageInputSchema = z.union([
  z.object({ uploadId: z.uuid(), text: pageText }),
  z.object({ data: z.string().max(Math.ceil(MAX_PAGE_IMAGE_SIZE / 3) * 4), text: pageText }),
])

const changeSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("publish"), version: z.uuid().nullable(), publicSlug: z.string().refine(isPublicSlug).optional(), menu: publicationInputSchema, pages: z.array(pageInputSchema).min(1).max(MAX_PDF_PAGES).optional() }),
  z.object({ action: z.literal("upload-pdf") }),
  z.object({ action: z.literal("upload-pages"), types: z.array(z.enum(["image/webp", "image/jpeg"])).min(1).max(MAX_PDF_PAGES) }),
  z.object({ action: z.literal("availability"), version: z.uuid(), paused: z.boolean() }),
])

const maxRequestBytes = 22 * 1024 * 1024
const noStore = { "Cache-Control": "no-store" }

async function readChange(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    throw new InvalidPublication("Envía una publicación en formato JSON.")
  }
  const reader = request.body?.getReader()
  if (!reader) throw new InvalidPublication("Falta la publicación.")
  const parts: Uint8Array[] = []
  let total = 0
  try {
    while (true) {
      const chunk = await reader.read()
      if (chunk.done) break
      total += chunk.value.byteLength
      if (total > maxRequestBytes) {
        await reader.cancel()
        throw new InvalidPublication("La publicación supera el tamaño admitido.")
      }
      parts.push(chunk.value)
    }
    return changeSchema.parse(JSON.parse(Buffer.concat(parts).toString("utf8")))
  } finally {
    reader.releaseLock()
  }
}

async function canPublish(businessId: string, local: boolean) {
  if (!directAuthEnabled()) return local && process.env.NODE_ENV === "development" && /^demo-[a-z0-9-]+$/.test(businessId)
  const reply = await coreFetch("/v1/me")
  if (reply.status === 401 || reply.status === 403) return false
  if (!reply.ok) throw new Error("Core no está disponible.")
  const { businesses }: { businesses: { id: string; role: string; products: string[] }[] } = await reply.json()
  const [business] = businesses
  return businesses.length === 1 && business.id === businessId && business.role === "admin" && business.products.includes("menu")
}

export async function POST(request: Request, { params }: { params: Promise<{ businessId: string }> }) {
  const error = (message: string, status: number) => Response.json({ error: message }, { status, headers: noStore })
  try {
    const store = publicationStore()
    if (!store) return error("El almacenamiento de Menu todavía no está configurado.", 503)
    const origin = directAuthEnabled() ? panelOrigin() : new URL(request.url).origin
    if (!origin || request.headers.get("origin") !== origin) return error("Origen no autorizado.", 403)
    const { businessId } = await params
    if (!/^[\w-]{1,120}$/.test(businessId) || !await canPublish(businessId, "directory" in store)) {
      return error("No tienes permiso de publicación para este negocio.", 403)
    }
    const change = await readChange(request)
    const slug = publicationSlug(businessId)
    if (change.action === "upload-pdf") {
      return Response.json(await createUpload(store, slug, "pdf", "application/pdf"), { headers: noStore })
    }
    if (change.action === "upload-pages") {
      return Response.json(await Promise.all(change.types.map(type => createUpload(store, slug, "page", type))), { headers: noStore })
    }
    const current = await readPublication(store, slug)
    if ((current?.record.version ?? null) !== change.version) throw new PublicationConflict()
    const address = current?.record.publicSlug ?? (change.action === "publish" ? change.publicSlug : undefined)
    const record = change.action === "availability" && current
      ? { ...current.record, paused: change.paused, version: randomUUID() }
      : change.action === "publish"
        ? { slug, publicSlug: address, version: randomUUID(), paused: current?.record.paused ?? false,
            menu: await storePublicationMedia(store, slug, change.menu, current?.record.menu, change.pages) }
        : null
    if (!record) return error("Publica la carta antes de cambiar su disponibilidad.", 404)
    if (change.action === "publish" && address && !current?.record.publicSlug) await reservePublicSlug(store, address, slug)
    await writePublication(store, record, current?.tag)
    return Response.json(record, { headers: noStore })
  } catch (cause) {
    if (cause instanceof PublicSlugConflict) return Response.json({ error: cause.message, field: "publicSlug" }, { status: 409, headers: noStore })
    if (cause instanceof PublicationConflict) return error(cause.message, 409)
    if (cause instanceof InvalidPublication) return error(cause.message, 400)
    if (cause instanceof z.ZodError || cause instanceof SyntaxError) return error("Revisa los datos de la carta antes de publicar.", 400)
    console.error("Error al guardar la publicación de Menu", cause)
    return error("No se pudo guardar la publicación. Inténtalo de nuevo.", 503)
  }
}

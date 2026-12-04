import { z } from "zod"

export const MAX_PDF_PAGES = 40
export const MAX_PDF_SIZE = 10 * 1024 * 1024
const image = z.string().max(1_000_000).regex(/^(?:\/koda-menu\/[\w-]+\.webp|data:image\/(?:webp|png|jpeg);base64,[\w+/=]+)$/)
const product = z.object({
  id: z.string().min(1).max(100),
  posId: z.string().min(1).max(100).optional(),
  name: z.string().max(100),
  category: z.string().max(60),
  description: z.string().max(600),
  price: z.number().finite().min(0).max(999999),
  photos: z.array(image).max(5),
  photoStyle: z.enum(["cover", "contain"]),
})
const menuFields = z.object({
  name: z.string().max(80),
  intro: z.string().max(200),
  accent: z.string().regex(/^#[\da-f]{6}$/i),
  gallery: z.array(image).max(5),
})
const pdfDocument = z.object({
  name: z.string().max(255),
  data: z.string().max(Math.ceil(MAX_PDF_SIZE / 3) * 4).regex(/^[\w+/=]+$/),
})

export const publishedMenuSchema = z.discriminatedUnion("format", [
  menuFields.extend({ format: z.literal("digital"), products: z.array(product).min(1).max(150) }),
  menuFields.extend({
    format: z.enum(["continuous", "book"]),
    pdf: pdfDocument,
    gap: z.number().int().min(0).max(48),
  }),
])

export type Product = z.infer<typeof product>
export type PublishedMenu = z.infer<typeof publishedMenuSchema>
export type MenuDraft = z.infer<typeof menuFields> & {
  format: PublishedMenu["format"]
  products: Product[]
  pdf: z.infer<typeof pdfDocument> | null
  gap: number
}

export function newProduct(category = ""): Product {
  return { id: crypto.randomUUID(), name: "", category, description: "", price: 0, photos: [], photoStyle: "cover" }
}

export function getPublication(draft: MenuDraft): PublishedMenu {
  const { products, pdf, gap, ...common } = draft
  if (!common.name.trim()) throw new Error("Escribe el nombre del restaurante.")
  if (common.format === "digital" && (!products.length || products.some(({ name, category }) => !name.trim() || !category.trim()))) {
    throw new Error("Agrega al menos un platillo y completa el nombre y la categoría de cada uno.")
  }
  if (common.format !== "digital" && !pdf) throw new Error("Carga un PDF para publicar este formato.")
  const result = publishedMenuSchema.safeParse(common.format === "digital" ? { ...common, products } : { ...common, pdf, gap })
  if (!result.success) throw new Error("Revisa los datos de tu menú antes de publicar.")
  return result.data
}

export function menuSlug(name: string) {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-|-$/g, "") || "carta"
}

export const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 })

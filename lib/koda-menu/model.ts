import { z } from "zod"
import { managedAssetPattern } from "./managed-publication"
import { CARD_ICONS } from "./card-icons"

export const MAX_PDF_PAGES = 40
export const MAX_PDF_SIZE = 10 * 1024 * 1024
export const MAX_PAGE_IMAGE_SIZE = 4 * 1024 * 1024
export const MAX_PAGE_TEXT = 6000
const image = z.string().max(1_000_000).refine(value => (managedAssetPattern.test(value) && !value.endsWith(".pdf")) || /^(?:\/koda-menu\/[\w-]+\.webp|data:image\/(?:webp|png|jpeg);base64,[\w+/=]+)$/.test(value))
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
const announcementSchema = z.object({
  id: z.string().min(1).max(100),
  enabled: z.boolean(),
  title: z.string().max(80),
  description: z.string().max(240),
  photo: image.nullable(),
  link: z.string().max(500),
  price: z.number().finite().min(0).max(999999).optional(),
  originalPrice: z.number().finite().min(0).max(999999).optional(),
  startsOn: z.iso.date().optional(),
  endsOn: z.iso.date().optional(),
}).refine(value => !value.startsOn || !value.endsOn || value.startsOn <= value.endsOn)
  .refine(value => value.originalPrice === undefined || (value.price !== undefined && value.originalPrice >= value.price))
  .refine(value => !value.enabled || (
  (value.photo || value.title.trim() || value.description.trim()) && (!value.link || z.url({ protocol: /^https$/ }).safeParse(value.link).success)
))

export type MenuAnnouncement = z.infer<typeof announcementSchema>
export function isValidAnnouncement(announcement: MenuAnnouncement) {
  return announcementSchema.safeParse({ ...announcement, enabled: true }).success
}

const announcementCalendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Mexico_City",
  calendar: "iso8601",
  numberingSystem: "latn",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

export function isAnnouncementInDateRange({ startsOn, endsOn }: Pick<MenuAnnouncement, "startsOn" | "endsOn">, now = new Date()) {
  if (!startsOn && !endsOn) return true

  const parts = announcementCalendar.formatToParts(now)
  const year = parts.find(part => part.type === "year")?.value
  const month = parts.find(part => part.type === "month")?.value
  const day = parts.find(part => part.type === "day")?.value
  const today = `${year}-${month}-${day}`
  return (!startsOn || today >= startsOn) && (!endsOn || today <= endsOn)
}

export type MenuBusiness = {
  id: string
  name: string
  category?: string
  iconName?: string
  brandColor: string
  hasUploadedLogo?: boolean
  logoUrl: string | null
}

const coverIconNames = CARD_ICONS.map(({ name }) => name)

const coverVisibilitySchema = z.object({
  intro: z.boolean(),
  color: z.boolean(),
  gallery: z.boolean(),
  logo: z.boolean(),
  icon: z.boolean(),
})

export const hiddenCover = { intro: false, color: false, gallery: false, logo: false, icon: false }

const menuFields = z.object({
  name: z.string().max(80),
  intro: z.string().max(200),
  accent: z.string().regex(/^#[\da-f]{6}$/i),
  gallery: z.array(image).max(5),
  logoUrl: image.nullable().optional(),
  coverMark: z.union([z.enum(["none", "logo"]), z.enum(coverIconNames)]).optional(),
  coverVisibility: coverVisibilitySchema.optional(),
  coverMarkMode: z.enum(["logo", "icon"]).optional(),
  coverMarkShape: z.enum(["square", "rounded", "circle", "rectangle"]).optional(),
  coverPattern: z.boolean().optional(),
  coverIconShape: z.enum(["square", "rounded", "circle", "rectangle"]).optional(),
  announcement: announcementSchema.optional(),
})
const pdfPageImage = z.object({
  url: z.string().refine(value => managedAssetPattern.test(value) && !value.endsWith(".pdf")),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  text: z.string().max(MAX_PAGE_TEXT),
})

export type PdfPageImage = z.infer<typeof pdfPageImage>

const pdfDocument = z.union([
  z.object({
    name: z.string().max(255),
    data: z.string().max(Math.ceil(MAX_PDF_SIZE / 3) * 4).regex(/^[\w+/=]+$/),
  }),
  z.object({
    name: z.string().max(255),
    url: z.string().refine(value => /^\/koda-menu\/[\w-]+\.pdf$/.test(value) || (managedAssetPattern.test(value) && value.endsWith(".pdf"))),
    bytes: z.number().int().positive().max(MAX_PDF_SIZE),
    // Las cartas publicadas antes de las imágenes no las tienen y se leen desde el PDF.
    pages: z.array(pdfPageImage).min(1).max(MAX_PDF_PAGES).optional(),
  }),
])

export type MenuPdf = z.infer<typeof pdfDocument>

export function menuPdfSource(pdf: MenuPdf) {
  return "url" in pdf ? pdf.url : pdf.data
}

export const pdfPublicationSchema = menuFields.extend({
  format: z.enum(["continuous", "book", "horizontal"]),
  pdf: pdfDocument,
  gap: z.number().int().min(0).max(48),
  pageBorder: z.number().int().min(0).max(4).optional(),
  pageRadius: z.number().int().min(0).max(24).optional(),
  pageWidth: z.number().int().min(60).max(100).optional(),
  pageButtons: z.boolean().optional(),
})

export const publishedMenuSchema = z.discriminatedUnion("format", [
  menuFields.extend({ format: z.literal("digital"), products: z.array(product).min(1).max(150) }),
  pdfPublicationSchema,
])

export type Product = z.infer<typeof product>
export type PublishedMenu = z.infer<typeof publishedMenuSchema>
export type MenuDraft = z.infer<typeof menuFields> & {
  format: PublishedMenu["format"]
  products: Product[]
  pdf: (MenuPdf & { updatedAt?: string }) | null
  announcements?: MenuAnnouncement[]
  showAnnouncements?: boolean
  gap: number
  pageBorder?: number
  pageRadius?: number
  pageWidth?: number
  pageButtons?: boolean
  colorMode?: "brand" | "custom"
}

export type MenuCoverPatch = Partial<Pick<MenuDraft, "intro" | "accent" | "colorMode" | "gallery" | "logoUrl" | "coverMark" | "coverMarkMode" | "coverPattern" | "coverMarkShape" | "coverIconShape" | "coverVisibility" | "pageButtons">>

export function getCoverVisibility(menu: Pick<PublishedMenu, "coverVisibility" | "coverMark" | "intro" | "gallery" | "logoUrl">) {
  if (menu.coverVisibility) return menu.coverVisibility
  const mark = menu.coverMark ?? (menu.logoUrl ? "logo" : "none")
  return {
    intro: Boolean(menu.intro),
    color: true,
    gallery: menu.gallery.length > 0,
    logo: mark === "logo" && Boolean(menu.logoUrl),
    icon: mark !== "none" && mark !== "logo",
  }
}

export function newProduct(category = ""): Product {
  return { id: crypto.randomUUID(), name: "", category, description: "", price: 0, photos: [], photoStyle: "cover" }
}

export function activeAnnouncement(draft: MenuDraft) {
  return (draft.announcements ?? (draft.announcement ? [draft.announcement] : [])).find(item => item.enabled)
}

export function getPublication(draft: MenuDraft): PublishedMenu {
  const { products, pdf, gap, colorMode: _, announcements: _announcements, showAnnouncements, ...common } = draft
  if (!common.name.trim()) throw new Error("Escribe el nombre del restaurante.")
  if (common.format === "digital" && (!products.length || products.some(({ name, category }) => !name.trim() || !category.trim()))) {
    throw new Error("Agrega al menos un platillo y completa el nombre y la categoría de cada uno.")
  }
  if (common.format !== "digital" && !pdf) throw new Error("Carga un PDF para publicar este formato.")
  common.announcement = showAnnouncements === false ? undefined : activeAnnouncement(draft)
  if (common.announcement?.enabled && !announcementSchema.safeParse(common.announcement).success) {
    throw new Error("Agrega una imagen o texto al anuncio. Si incluyes un enlace, debe ser HTTPS.")
  }
  if (!common.announcement?.enabled) delete common.announcement
  if (common.coverVisibility) {
    if (!common.coverVisibility.intro) common.intro = ""
    if (!common.coverVisibility.gallery) common.gallery = []
    const patternMode = common.coverPattern ? common.coverMarkMode : undefined
    if (!common.coverVisibility.logo && patternMode !== "logo") delete common.logoUrl
    if (!common.coverVisibility.icon && patternMode !== "icon") delete common.coverMark
  }
  const result = publishedMenuSchema.safeParse(common.format === "digital" ? { ...common, products } : { ...common, pdf, gap })
  if (!result.success) throw new Error("Revisa los datos de tu menú antes de publicar.")
  return result.data
}

export function menuSlug(name: string) {
  return name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").slice(0, 60).replace(/^-|-$/g, "") || "carta"
}

export const mxn = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 2 })

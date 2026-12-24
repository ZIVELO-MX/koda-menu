import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { PDFDocument } from "pdf-lib"
import { MAX_PAGE_IMAGE_SIZE, MAX_PDF_PAGES, MAX_PDF_SIZE, type MenuPdf, type PdfPageImage } from "./model"
import { readImageSize } from "./image-size"
import { type PdfPublication } from "./managed-publication"
import { publicationStore, readUpload, saveAsset } from "./publication-store"

type Store = NonNullable<ReturnType<typeof publicationStore>>

export class InvalidPublication extends Error {}

type PendingPdf = { name: string; uploadId: string }
export type PendingPage = { text: string } & ({ uploadId: string } | { data: string })
type PublishedPdf = Extract<MenuPdf, { url: string }>
type PublicationInput = Omit<PdfPublication, "pdf"> & { pdf: MenuPdf | PendingPdf }

function decode(data: string) {
  const bytes = Buffer.from(data, "base64")
  if (!bytes.length || bytes.toString("base64") !== data) throw new InvalidPublication("El archivo está incompleto.")
  return bytes
}

function reuse(url: string, previousUrls: Set<string>) {
  if (!previousUrls.has(url)) throw new InvalidPublication("El archivo no pertenece a la publicación actual.")
  return url
}

async function bundledFile(url: string) {
  try {
    return await readFile(join(process.cwd(), "public", url))
  } catch {
    throw new InvalidPublication("El archivo de ejemplo ya no está disponible. Sube una copia.")
  }
}

async function preparePdf(store: Store, slug: string, pdf: MenuPdf | PendingPdf, previous: PdfPublication | undefined): Promise<PublishedPdf | { name: string; bytes: Buffer; pageCount: number }> {
  if ("url" in pdf && pdf.url.startsWith("/api/")) {
    if (!previous || !("url" in previous.pdf) || previous.pdf.url !== pdf.url) {
      throw new InvalidPublication("El PDF no pertenece a la publicación actual.")
    }
    return { name: pdf.name, url: pdf.url, bytes: previous.pdf.bytes, pages: previous.pdf.pages }
  }
  const bytes = "uploadId" in pdf
    ? await readUpload(store, slug, "pdf", pdf.uploadId)
    : "url" in pdf ? await bundledFile(pdf.url) : decode(pdf.data)
  if (!bytes) throw new InvalidPublication("La carga del PDF no está disponible. Vuelve a subirlo.")
  if (bytes.length > MAX_PDF_SIZE || bytes.subarray(0, 5).toString() !== "%PDF-") {
    throw new InvalidPublication("Sube un PDF válido de hasta 10 MiB.")
  }
  try {
    const document = await PDFDocument.load(bytes, { throwOnInvalidObject: true, updateMetadata: false })
    if (document.getPageCount() >= 1 && document.getPageCount() <= MAX_PDF_PAGES) return { name: pdf.name, bytes, pageCount: document.getPageCount() }
  } catch {
    throw new InvalidPublication("Sube un PDF válido y sin contraseña.")
  }
  throw new InvalidPublication(`El PDF debe tener entre 1 y ${MAX_PDF_PAGES} páginas.`)
}

async function preparePage(store: Store, slug: string, page: PendingPage) {
  const bytes = "uploadId" in page ? await readUpload(store, slug, "page", page.uploadId) : decode(page.data)
  const size = bytes && bytes.length <= MAX_PAGE_IMAGE_SIZE ? readImageSize(bytes) : undefined
  if (!bytes || !size?.width || !size.height) throw new InvalidPublication("No se recibieron bien las páginas de la carta. Inténtalo de nuevo.")
  return { bytes, text: page.text, ...size }
}

async function preparePhoto(photo: string, previousUrls: Set<string>) {
  if (photo.startsWith("/api/")) return reuse(photo, previousUrls)
  const bundled = photo.startsWith("/koda-menu/")
  const [type, data] = bundled ? ["data:image/webp;base64", ""] : photo.split(",")
  const bytes = bundled ? await bundledFile(photo) : decode(data)
  if (type === "data:image/png;base64" && bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return { bytes, extension: "png" }
  if (type === "data:image/jpeg;base64" && bytes.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) return { bytes, extension: "jpg" }
  if (type === "data:image/webp;base64" && bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return { bytes, extension: "webp" }
  throw new InvalidPublication("Selecciona una foto válida en JPG, PNG o WebP.")
}

export async function storePublicationMedia(store: Store, slug: string, menu: PublicationInput, previous?: PdfPublication, newPages?: PendingPage[]): Promise<PdfPublication> {
  const allowed = new Set([...(previous?.gallery ?? []), previous?.logoUrl, previous?.announcement?.photo].filter((url): url is string => !!url))
  const [pdf, pages, gallery, logo, announcement] = await Promise.all([
    preparePdf(store, slug, menu.pdf, previous),
    newPages && Promise.all(newPages.map(page => preparePage(store, slug, page))),
    Promise.all(menu.gallery.map(photo => preparePhoto(photo, allowed))),
    menu.logoUrl ? preparePhoto(menu.logoUrl, allowed) : menu.logoUrl,
    menu.announcement?.photo ? preparePhoto(menu.announcement.photo, allowed) : menu.announcement?.photo,
  ])
  if (pages && "pageCount" in pdf && pages.length !== pdf.pageCount) {
    throw new InvalidPublication("Las páginas no corresponden al PDF. Inténtalo de nuevo.")
  }
  function upload(photo: Awaited<ReturnType<typeof preparePhoto>>) {
    return typeof photo === "string" ? photo : saveAsset(store, slug, photo.bytes, photo.extension)
  }
  const [pdfFile, pageImages, photos, logoUrl, announcementPhoto] = await Promise.all([
    "url" in pdf ? { name: pdf.name, url: pdf.url, bytes: pdf.bytes } : saveAsset(store, slug, pdf.bytes, "pdf")
      .then(url => ({ name: pdf.name, url, bytes: pdf.bytes.length })),
    pages ? Promise.all(pages.map(async ({ bytes, extension, width, height, text }): Promise<PdfPageImage> =>
      ({ url: await saveAsset(store, slug, bytes, extension), width, height, text }))) : "pages" in pdf ? pdf.pages : undefined,
    Promise.all(gallery.map(upload)),
    logo ? upload(logo) : logo,
    announcement ? upload(announcement) : announcement,
  ])
  return { ...menu, pdf: { ...pdfFile, ...(pageImages && { pages: pageImages }) }, gallery: photos, logoUrl,
    announcement: menu.announcement && { ...menu.announcement, photo: announcementPhoto ?? null } }
}

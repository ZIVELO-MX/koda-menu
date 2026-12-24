import { MAX_PAGE_IMAGE_SIZE, MAX_PAGE_TEXT } from "./model"
import { openMenuPdf, readPageText } from "./pdf"

const pageWidth = 2160
// Safari en iPhone limita cada canvas a unos 16.7 millones de píxeles.
const maxPixels = 16_000_000

async function encode(canvas: HTMLCanvasElement) {
  for (const quality of [0.8, 0.6, 0.4]) {
    const create = (type: string) => new Promise<Blob | null>(resolve => canvas.toBlob(resolve, type, quality))
    let blob = await create("image/webp")
    // Un navegador que no codifica WebP devuelve PNG.
    if (blob?.type !== "image/webp") blob = await create("image/jpeg")
    if (blob && blob.size <= MAX_PAGE_IMAGE_SIZE) return blob
  }
  throw new Error("No se pudo preparar la página.")
}

/** Convierte cada página de la carta en una imagen nítida al ampliar, con su texto. */
export async function renderPageImages(source: string) {
  const request = openMenuPdf(source)
  const canvas = document.createElement("canvas")
  try {
    const pdf = await request.promise
    const pages: { image: Blob; text: string }[] = []
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const natural = page.getViewport({ scale: 1 })
      const scale = Math.min(pageWidth / natural.width, Math.sqrt(maxPixels / (natural.width * natural.height)))
      const viewport = page.getViewport({ scale })
      canvas.width = Math.floor(viewport.width)
      canvas.height = Math.floor(viewport.height)
      await page.render({ canvas, viewport }).promise
      pages.push({ image: await encode(canvas), text: (await readPageText(page)).slice(0, MAX_PAGE_TEXT) })
      page.cleanup()
    }
    return pages
  } catch {
    throw new Error("No se pudieron preparar las páginas de la carta. Inténtalo de nuevo.")
  } finally {
    canvas.width = canvas.height = 0
    await request.destroy()
  }
}

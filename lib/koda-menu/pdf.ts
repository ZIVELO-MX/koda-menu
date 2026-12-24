import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type PDFPageProxy } from "pdfjs-dist"
import { fromBase64 } from "./publication"

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()

export function openMenuPdf(data: string) {
  const source = data.startsWith("/") ? { url: data } : { data: fromBase64(data) }
  return getDocument({ ...source, enableXfa: false, stopAtErrors: true })
}

export async function readPageText(page: PDFPageProxy) {
  const { items } = await page.getTextContent()
  return items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : "") : "").join("")
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n\s*/g, "\n").trim()
}

// Ancho útil de la carta en un celular de 375 px y tamaño mínimo cómodo de lectura.
const phoneWidth = 357
const minTextSize = 8

/** Indica si más de un tercio del texto quedaría demasiado pequeño en un celular. */
export async function hasSmallText(pdf: PDFDocumentProxy) {
  let total = 0
  let small = 0
  for (let number = 1; number <= Math.min(pdf.numPages, 10); number++) {
    const page = await pdf.getPage(number)
    const scale = phoneWidth / page.getViewport({ scale: 1 }).width
    for (const item of (await page.getTextContent()).items) {
      if (!("str" in item)) continue
      const length = item.str.trim().length
      total += length
      if (Math.hypot(item.transform[2], item.transform[3]) * scale < minTextSize) small += length
    }
  }
  return small * 3 > total
}

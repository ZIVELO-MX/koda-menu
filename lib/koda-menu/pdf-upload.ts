import { readDataUrl } from "./files"
import { MAX_PDF_PAGES, MAX_PDF_SIZE } from "./model"

export async function readMenuPdf(file: File) {
  if (file.size > MAX_PDF_SIZE || await file.slice(0, 5).text() !== "%PDF-") {
    throw new Error("Selecciona un PDF válido de hasta 10 MB.")
  }
  const data = (await readDataUrl(file)).split(",")[1]
  const { openMenuPdf } = await import("./pdf")
  const request = openMenuPdf(data)
  try {
    const document = await request.promise
    if (document.numPages > MAX_PDF_PAGES) throw new Error(`El PDF debe tener ${MAX_PDF_PAGES} páginas o menos.`)
    return { name: file.name.slice(0, 255), data, updatedAt: new Date().toISOString() }
  } finally {
    await request.destroy()
  }
}

import { readDataUrl } from "./files"
import { MAX_PDF_PAGES, MAX_PDF_SIZE } from "./model"

export async function readMenuPdf(file: File) {
  if (file.size > MAX_PDF_SIZE) throw new Error("El PDF debe pesar 10 MB o menos.")
  if (await file.slice(0, 5).text() !== "%PDF-") throw new Error("Selecciona un archivo PDF válido.")

  const data = (await readDataUrl(file)).split(",")[1]
  const { hasSmallText, openMenuPdf } = await import("./pdf")
  const request = openMenuPdf(data)
  try {
    const document = await request.promise.catch(error => {
      if (error instanceof Error && error.name === "PasswordException") {
        throw new Error("El PDF está protegido con contraseña. Sube una copia sin contraseña.")
      }
      throw new Error("No se pudo abrir el PDF. Guarda una nueva copia e inténtalo de nuevo.")
    })
    if (document.numPages < 1) throw new Error("El PDF debe tener al menos una página.")
    if (document.numPages > MAX_PDF_PAGES) throw new Error(`El PDF debe tener ${MAX_PDF_PAGES} páginas o menos.`)

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      try {
        const page = await document.getPage(pageNumber)
        await page.getOperatorList()
        page.cleanup()
      } catch {
        throw new Error(`No se pudo leer la página ${pageNumber} del PDF. Guarda una nueva copia e inténtalo de nuevo.`)
      }
    }
    const smallText = await hasSmallText(document).catch(() => false)
    return { pdf: { name: file.name.slice(0, 255), data, updatedAt: new Date().toISOString() }, smallText }
  } finally {
    await request.destroy()
  }
}

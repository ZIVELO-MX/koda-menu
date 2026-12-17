import { getDocument, GlobalWorkerOptions } from "pdfjs-dist"
import { fromBase64 } from "./publication"

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString()

export function openMenuPdf(data: string) {
  const source = data.startsWith("/") ? { url: data } : { data: fromBase64(data) }
  return getDocument({ ...source, enableXfa: false, stopAtErrors: true })
}

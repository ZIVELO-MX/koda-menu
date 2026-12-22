export function saveFile(blob: Blob, name: string) {
  const link = document.createElement("a")
  const url = URL.createObjectURL(blob)
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function readDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error("No se pudo leer el archivo."))
    reader.readAsDataURL(file)
  })
}

export async function resizePhoto(file: File) {
  return (await resizePhotoWithDimensions(file)).url
}

export async function resizePhotoWithDimensions(file: File, { allowSvg = false } = {}) {
  const svg = allowSvg && file.type === "image/svg+xml"
  if ((!svg && !["image/jpeg", "image/png", "image/webp"].includes(file.type)) || file.size > 10 * 1024 * 1024) {
    throw new Error(allowSvg ? "Usa imágenes SVG, JPG, PNG o WebP de hasta 10 MB." : "Usa imágenes JPG, PNG o WebP de hasta 10 MB.")
  }

  let source: CanvasImageSource
  let width: number
  let height: number
  let release: () => void
  if (svg) {
    const image = new Image()
    const objectUrl = URL.createObjectURL(file)
    try {
      image.src = objectUrl
      await image.decode()
    } catch {
      URL.revokeObjectURL(objectUrl)
      throw new Error("No se pudo leer el SVG.")
    }
    source = image
    width = image.naturalWidth
    height = image.naturalHeight
    release = () => URL.revokeObjectURL(objectUrl)
  } else {
    const bitmap = await createImageBitmap(file)
    source = bitmap
    width = bitmap.width
    height = bitmap.height
    release = () => bitmap.close()
  }
  try {
    if (!width || !height) throw new Error("No se pudieron leer las dimensiones del logo.")
    const scale = Math.min(1, 900 / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(width * scale))
    canvas.height = Math.max(1, Math.round(height * scale))
    const context = canvas.getContext("2d")
    if (!context) throw new Error("No se pudo preparar la imagen.")
    context.drawImage(source, 0, 0, canvas.width, canvas.height)
    const url = canvas.toDataURL("image/webp", 0.75)
    if (url.length > 1_000_000) throw new Error("La foto es demasiado grande. Prueba con una imagen más ligera.")
    return { url, width, height }
  } finally {
    release()
  }
}

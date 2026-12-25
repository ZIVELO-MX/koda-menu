import { findPublicMenu } from "@/lib/koda-menu/read-public-menu"
import { renderShareImage } from "@/lib/koda-menu/share-image"

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const found = await findPublicMenu((await params).slug)
  const { image, complete } = await renderShareImage(found?.example)
  // Solo la versión vigente se guarda más tiempo; una imagen incompleta o genérica se vuelve a pedir pronto.
  const current = complete && found?.example && new URL(request.url).searchParams.get("v") === found.key
  image.headers.set("Cache-Control", `public, max-age=${current ? 86400 : 300}`)
  return image
}

import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PublicMenu } from "@/components/koda-menu/public-menu"
import { defaultPublicOrigin, publicOrigin } from "@/lib/koda-menu/origins"
import { findPublicMenu } from "@/lib/koda-menu/read-public-menu"
import { shareImageSize } from "@/lib/koda-menu/share-image-size"
import { publicMenuUrl } from "@/lib/koda-menu/urls"
import "../../menu-motion.css"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const menu = await findPublicMenu(slug)
  const title = !menu ? "Carta no disponible | Koda Menu" : menu.name ? `Carta de ${menu.name}` : "Carta del restaurante | Koda Menu"
  const metadata: Metadata = { title: { absolute: title }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }
  if (!menu) return metadata

  const { example, key, name } = menu
  const description = example?.intro || (name ? `Consulta la carta de ${name}.` : "Consulta la carta del restaurante.")
  const url = publicMenuUrl(slug)
  // La versión cambia con cada publicación: así las apps no reutilizan la imagen anterior.
  const image = { url: `${url}/og?v=${encodeURIComponent(key)}`, ...shareImageSize, alt: title }
  return {
    ...metadata,
    metadataBase: new URL(publicOrigin() ?? defaultPublicOrigin),
    description,
    openGraph: { type: "website", locale: "es_MX", siteName: "Koda Menu", title, description, url, images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  }
}

export default async function PublicMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const found = await findPublicMenu(slug)
  if (!found) notFound()
  const { key, ...menu } = found
  return <PublicMenu key={key} {...menu} />
}

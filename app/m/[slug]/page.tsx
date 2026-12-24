import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { PublicMenu } from "@/components/koda-menu/public-menu"
import { findPublicMenu } from "@/lib/koda-menu/read-public-menu"
import "../../menu-motion.css"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const menu = await findPublicMenu((await params).slug)
  const title = !menu ? "Carta no disponible | Koda Menu" : menu.name ? `Carta de ${menu.name}` : "Carta del restaurante | Koda Menu"
  return { title: { absolute: title }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }
}

export default async function PublicMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const found = await findPublicMenu(slug)
  if (!found) notFound()
  const { key, ...menu } = found
  return <PublicMenu key={key} {...menu} />
}

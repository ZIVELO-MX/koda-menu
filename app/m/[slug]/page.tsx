import type { Metadata } from "next"
import { PublicMenu } from "@/components/koda-menu/public-menu"
import { readPublicMenu } from "@/lib/koda-menu/read-public-menu"
import "../../koda-menu/menu-motion.css"

export const dynamic = "force-dynamic"

export const metadata: Metadata = { title: { absolute: "Carta del restaurante | Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

export default async function PublicMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { key, ...menu } = await readPublicMenu(slug)
  return <PublicMenu key={key} {...menu} />
}

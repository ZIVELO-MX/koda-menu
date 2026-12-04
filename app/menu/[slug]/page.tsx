import type { Metadata } from "next"
import { PublicMenu } from "@/components/koda-menu/public-menu"
import { loadExamplePublication } from "@/lib/koda-menu/examples"
import "../../koda-menu/menu-motion.css"

export const metadata: Metadata = { title: { absolute: "Carta del restaurante | Koda Menu" }, icons: { icon: "/koda-menu/logo.svg" }, robots: { index: false, follow: false } }

export default async function PublicMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  return <PublicMenu key={slug} example={await loadExamplePublication(slug)} />
}

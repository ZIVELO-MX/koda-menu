import { PublicMenu } from "@/components/koda-menu/public-menu"
import { readPublicMenu } from "@/lib/koda-menu/read-public-menu"
import "../../koda-menu/menu-motion.css"

export { metadata } from "../../m/[slug]/page"
export const dynamic = "force-dynamic"

export default async function LegacyMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const { key, ...menu } = await readPublicMenu(slug, true)
  return <PublicMenu key={key} {...menu} />
}

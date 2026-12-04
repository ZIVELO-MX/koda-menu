import { readFile } from "node:fs/promises"
import path from "node:path"
import { getPublication, type MenuDraft } from "./model"

export const menuExamples = [
  { id: "demo-digital", label: "Menú digital", name: "Casa Maguey", email: "casa.maguey@example.com", format: "digital" },
  { id: "demo-pdf-continuo", label: "PDF continuo", name: "Maguey Cocina", email: "maguey.cocina@example.com", format: "continuous" },
  { id: "demo-pdf-libro", label: "PDF libro", name: "Mesa del Maguey", email: "mesa.maguey@example.com", format: "book" },
] as const

const digital: MenuDraft = {
  format: "digital", name: "Casa Maguey", intro: "Cocina mexicana de temporada", accent: "#a44a29",
  pdf: null, gap: 16, gallery: ["/koda-menu/tacos.webp", "/koda-menu/ensalada.webp"],
  products: [
    { id: "tacos", name: "Tacos de la casa", category: "De la cocina", description: "Tres tacos con cebolla morada, cilantro fresco y salsa tatemada.", price: 145, photos: ["/koda-menu/tacos.webp", "/koda-menu/ensalada.webp"], photoStyle: "cover" },
    { id: "ensalada", name: "Ensalada de temporada", category: "De la cocina", description: "Verduras de temporada y vinagreta de la casa.", price: 115, photos: ["/koda-menu/ensalada.webp"], photoStyle: "cover" },
    { id: "jamaica", name: "Agua de jamaica", category: "Bebidas", description: "Infusión fría de flor de jamaica.", price: 55, photos: [], photoStyle: "cover" },
  ],
}

export async function loadMenuExamples() {
  const data = await readFile(path.join(process.cwd(), "public/koda-menu/casa-maguey.pdf"), "base64")
  return menuExamples.map(({ format, name, ...example }) => {
    const draft: MenuDraft = format === "digital" ? digital : {
      ...digital, name, format, products: [], gallery: [], gap: 12, pdf: { name: "casa-maguey.pdf", data },
    }
    return { ...example, draft }
  })
}

export async function loadExamplePublication(slug: string) {
  if (!menuExamples.some(example => example.id === slug)) return undefined
  const example = (await loadMenuExamples()).find(example => example.id === slug)
  return example ? getPublication(example.draft) : undefined
}

export type MenuExample = Awaited<ReturnType<typeof loadMenuExamples>>[number]

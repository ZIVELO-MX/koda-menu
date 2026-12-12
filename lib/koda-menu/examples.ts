import { readFile, stat } from "node:fs/promises"
import path from "node:path"
import { getPublication, type MenuDraft } from "./model"

const demoName = "Café El Patio"
const demoEmail = "cafe.el.patio@example.com"
const demoPdf = "cafe-el-patio.pdf"

export const menuExamples = [
  { id: "demo-digital", label: "Menú digital", format: "digital" },
  { id: "demo-pdf-continuo", label: "PDF continuo", format: "continuous" },
  { id: "demo-pdf-horizontal", label: "PDF horizontal", format: "horizontal" },
  { id: "demo-pdf-libro", label: "PDF libro", format: "book" },
] as const

const digital: MenuDraft = {
  format: "digital", name: demoName, intro: "Café, pan dulce y cocina de temporada.", accent: "#a44a29",
  pdf: null, gap: 16, gallery: ["/koda-menu/tacos.webp", "/koda-menu/ensalada.webp"],
  products: [
    { id: "tacos", name: "Tacos de la casa", category: "De la cocina", description: "Tres tacos con cebolla morada, cilantro fresco y salsa tatemada.", price: 145, photos: ["/koda-menu/tacos.webp", "/koda-menu/ensalada.webp"], photoStyle: "cover" },
    { id: "ensalada", name: "Ensalada de temporada", category: "De la cocina", description: "Verduras de temporada y vinagreta de la casa.", price: 115, photos: ["/koda-menu/ensalada.webp"], photoStyle: "cover" },
    { id: "americano", name: "Americano", category: "Café y pan dulce", description: "Espresso con agua caliente.", price: 48, photos: [], photoStyle: "cover" },
    { id: "latte", name: "Latte", category: "Café y pan dulce", description: "Espresso con leche vaporizada.", price: 65, photos: [], photoStyle: "cover" },
    { id: "concha", name: "Concha de vainilla", category: "Café y pan dulce", description: "Pan dulce con costra de vainilla.", price: 42, photos: [], photoStyle: "cover" },
  ],
}

export async function loadMenuExamples() {
  const file = path.join(process.cwd(), "public", "koda-menu", demoPdf)
  const [data, info] = await Promise.all([readFile(file, "base64"), stat(file)])
  return menuExamples.map(({ format, ...example }) => {
    const draft: MenuDraft = format === "digital" ? digital : {
      ...digital, format, products: [], gallery: [], gap: 12, colorMode: "brand",
      announcements: [
        {
          id: "demo-el-patio-promo", enabled: true, title: "Tacos de la casa",
          description: "Prueba los tacos de El Patio con salsa tatemada.",
          photo: "/koda-menu/tacos.webp", link: "", price: 109, originalPrice: 129,
          startsOn: "2026-12-01", endsOn: "2026-12-31",
        },
        {
          id: "demo-el-patio-ensalada", enabled: false, title: "Ensalada de temporada",
          description: "Verduras de temporada con vinagreta de la casa.",
          photo: "/koda-menu/ensalada.webp", link: "", startsOn: "2026-12-01", endsOn: "2026-12-15",
        },
        {
          id: "demo-el-patio-pan", enabled: false, title: "Pan del día",
          description: "Pregunta por el pan artesanal recién horneado.",
          photo: null, link: "",
        },
      ],
      pdf: { name: demoPdf, data, updatedAt: info.mtime.toISOString() },
    }
    return { ...example, email: demoEmail, draft }
  })
}

export async function loadExamplePublication(slug: string) {
  if (!menuExamples.some(example => example.id === slug)) return undefined
  const example = (await loadMenuExamples()).find(example => example.id === slug)
  return example ? getPublication(example.draft) : undefined
}

export type MenuExample = Awaited<ReturnType<typeof loadMenuExamples>>[number]

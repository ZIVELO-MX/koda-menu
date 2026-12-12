import { readFile, stat } from "node:fs/promises"
import path from "node:path"
import { getPublication, type MenuDraft } from "./model"

const demoName = "Café El Patio"
const demoEmail = "cafe.el.patio@example.com"
const demoPdf = "cafe-el-patio.pdf"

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

async function loadDemoPdf(name: string) {
  const file = path.join(process.cwd(), "public", "koda-menu", name)
  const [data, info] = await Promise.all([readFile(file, "base64"), stat(file)])
  return { name, data, updatedAt: info.mtime.toISOString() }
}

async function loadPatioExample() {
  const pdf = await loadDemoPdf(demoPdf)
  const draft: MenuDraft = {
    ...digital, format: "continuous", products: [], gallery: [], gap: 20, colorMode: "brand",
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
    pdf,
  }
  return { id: "demo-cafe-el-patio", email: demoEmail, draft }
}

async function loadMagueyExample() {
  const pdf = await loadDemoPdf("casa-maguey.pdf")
  const draft: MenuDraft = {
    ...digital,
    name: "Casa Maguey",
    intro: "Cocina mexicana de temporada.",
    format: "continuous",
    products: [],
    gap: 20,
    colorMode: "brand",
    pdf,
  }
  return { id: "demo-casa-maguey", email: "casa.maguey@example.com", draft }
}

export function loadMenuExamples() {
  return Promise.all([loadPatioExample(), loadMagueyExample()])
}

export async function loadExamplePublication(slug: string) {
  if (slug === "demo-digital") return getPublication(digital)
  if (slug === "demo-casa-maguey") return getPublication((await loadMagueyExample()).draft)

  const format = {
    "demo-cafe-el-patio": "continuous",
    "demo-pdf-continuo": "continuous",
    "demo-pdf-horizontal": "horizontal",
    "demo-pdf-libro": "book",
  } as const
  if (!Object.hasOwn(format, slug)) return undefined

  const { draft } = await loadPatioExample()
  return getPublication({ ...draft, format: format[slug as keyof typeof format] })
}

export type MenuExample = Awaited<ReturnType<typeof loadMenuExamples>>[number]

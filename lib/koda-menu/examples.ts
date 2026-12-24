import { readFile, stat } from "node:fs/promises"
import path from "node:path"
import { getPublication, type MenuDraft } from "./model"
import { demoBusinessId, demoMenuSlug } from "./urls"

const digital: MenuDraft = {
  format: "digital", name: "Café Hola Koda", intro: "Café, pan dulce y cocina de temporada.", accent: "#a44a29",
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

async function loadCafeExample() {
  const name = "cafe-hola-koda.pdf"
  const info = await stat(path.join(process.cwd(), "public", "koda-menu", name))
  const draft: MenuDraft = {
    format: "continuous", name: "Café Hola Koda", intro: "Café rico y pan recién horneado.", accent: "#ff6b35",
    products: [], gallery: ["hola", "combo", "fidelity", "menu"].map(photo => `/koda-menu/cafe-hola-koda-${photo}.webp`),
    colorMode: "brand", logoUrl: "/koda-menu/cafe-hola-koda-logo.webp", coverMark: "logo", coverMarkMode: "logo",
    coverMarkShape: "circle", coverPattern: true,
    gap: 16, pageRadius: 20, pageWidth: 100,
    announcements: [{
      id: "cafe-hola-koda-combo", enabled: true, title: "Tu café ya tiene pareja",
      description: "Americano y concha de vainilla, recién salidos para ti.",
      photo: "/koda-menu/cafe-hola-koda-anuncio.webp", link: "", price: 69, originalPrice: 80,
    }, {
      id: "cafe-hola-koda-familia", enabled: false, title: "Únete a la familia Koda",
      description: "Sube tu carta, ponle tu marca y compártela con un QR.",
      photo: "/koda-menu/cafe-hola-koda-menu.webp", link: "https://menu.holakoda.com/",
    }],
    pdf: { name, url: `/koda-menu/${name}`, bytes: info.size, updatedAt: info.mtime.toISOString() },
  }
  return { id: demoBusinessId, email: "cafe.hola.koda@example.com", draft }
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

async function loadLocalExample(): Promise<MenuExample | undefined> {
  if (process.env.NODE_ENV !== "development") return undefined

  try {
    const contents = await readFile(path.join(process.cwd(), ".local", "koda-menu-example.json"), "utf8")
    return JSON.parse(contents) as MenuExample
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined
    throw error
  }
}

export async function loadMenuExamples() {
  const [cafe, maguey, local] = await Promise.all([loadCafeExample(), loadMagueyExample(), loadLocalExample()])
  return local ? [cafe, maguey, local] : [cafe, maguey]
}

export async function loadExamplePublication(slug: string) {
  if (slug === "demo-digital") return getPublication(digital)
  if (slug === "demo-casa-maguey") return getPublication((await loadMagueyExample()).draft)

  const format = {
    [demoMenuSlug]: "continuous",
    "cafe-el-patio": "continuous",
    "demo-cafe-el-patio": "continuous",
    "demo-pdf-continuo": "continuous",
    "demo-pdf-horizontal": "horizontal",
    "demo-pdf-libro": "book",
  } as const
  if (!Object.hasOwn(format, slug)) {
    const local = await loadLocalExample()
    return local?.id === slug ? getPublication(local.draft) : undefined
  }

  const { draft } = await loadCafeExample()
  return getPublication({ ...draft, format: format[slug as keyof typeof format] })
}

export type MenuExample = { id: string; email: string; draft: MenuDraft }

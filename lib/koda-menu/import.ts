import { z } from "zod"
import { newProduct, type Product } from "./model"

export const inventoryExportSchema = z.object({
  version: z.literal(1),
  items: z.array(z.object({
    id: z.string().min(1).max(100),
    name: z.string().trim().min(1).max(100),
    category: z.string().trim().min(1).max(60),
    description: z.string().max(600).default(""),
    price: z.number().finite().min(0).max(999999),
  })).max(150),
}).refine(({ items }) => new Set(items.map(({ id }) => id)).size === items.length, "El inventario contiene identificadores duplicados.")

export type InventoryExport = z.input<typeof inventoryExportSchema>

export function mergeInventory(products: Product[], payload: InventoryExport, selected: ReadonlySet<string>) {
  const { items } = inventoryExportSchema.parse(payload)
  const existing = new Map(products.flatMap(product => product.posId ? [[product.posId, product] as const] : []))
  const incoming = new Map(items.filter(({ id }) => selected.has(id)).map(({ id, ...fields }) => [
    id, { ...(existing.get(id) ?? newProduct()), ...fields, posId: id },
  ]))
  return [
    ...products.map(product => product.posId ? incoming.get(product.posId) ?? product : product),
    ...Array.from(incoming).filter(([id]) => !existing.has(id)).map(([, product]) => product),
  ]
}

export const exampleInventory: InventoryExport = {
  version: 1,
  items: [
    { id: "pos-001", name: "Chilaquiles verdes", category: "De la cocina", price: 125 },
    { id: "pos-002", name: "Cappuccino", category: "Café y pan dulce", price: 62 },
    { id: "pos-003", name: "Panqué de plátano", category: "Café y pan dulce", price: 55 },
  ],
}

const columns = ["categoría", "nombre", "descripción", "precio"]
export const csvTemplate = "\uFEFF" + columns.join(",") + '\r\nDe la cocina,Tacos de la casa,"Tres tacos con salsa, cebolla y cilantro",145.00\r\n'

function readRows(text: string) {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let state: "plain" | "quoted" | "closed" = "plain"
  const input = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n")

  for (let index = 0; index < input.length; index++) {
    const char = input[index]
    if (state === "quoted") {
      if (char === '"' && input[index + 1] === '"') { cell += '"'; index++; continue }
      if (char === '"') { state = "closed"; continue }
      cell += char
    } else if (char === "," || char === "\n") {
      row.push(cell.trim())
      cell = ""
      state = "plain"
      if (char === "\n") { rows.push(row); row = [] }
    } else if (char === '"' && state === "plain" && !cell) {
      state = "quoted"
    } else if (state === "closed" || char === '"') {
      throw new Error(`Fila ${rows.length + 1}: revisa las comillas del CSV.`)
    } else {
      cell += char
    }
  }
  if (state === "quoted") throw new Error(`Fila ${rows.length + 1}: falta cerrar un campo entre comillas.`)
  if (row.length || cell || state === "closed") rows.push([...row, cell.trim()])
  return rows
}

export function readMenuCsv(text: string) {
  const [header, ...rows] = readRows(text)
  if (header?.length !== columns.length || columns.some((name, index) => header[index].toLowerCase() !== name)) {
    throw new Error("Usa los encabezados de la plantilla CSV.")
  }
  const products: Product[] = []
  const errors: string[] = []
  rows.forEach(([category, name, description, rawPrice, ...extra], index) => {
    if (![category, name, description, rawPrice, ...extra].some(Boolean)) return
    const price = Number(rawPrice)
    if (!category || category.length > 60 || !name || name.length > 100 || description === undefined ||
        description.length > 600 || !/^\d+(?:\.\d{1,2})?$/.test(rawPrice ?? "") || price > 999999 || extra.length) {
      errors.push(`Fila ${index + 2}: revisa categoría, nombre, descripción y precio en MXN.`)
      return
    }
    products.push({ ...newProduct(category), name, description, price })
  })
  if (!products.length && !errors.length) errors.push("El CSV no contiene platillos.")
  return { products, errors }
}

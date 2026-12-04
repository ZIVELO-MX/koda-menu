"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { BrandColorField } from "@/components/ui/brand-color-field"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { readDataUrl } from "@/lib/koda-menu/files"
import { type InventoryExport } from "@/lib/koda-menu/import"
import { MAX_PDF_PAGES, MAX_PDF_SIZE, mxn, newProduct, type MenuDraft, type Product } from "@/lib/koda-menu/model"
import { cn } from "@/lib/utils"
import { MenuField, PhotoFields } from "./menu-fields"
import { MenuImport } from "./menu-import"
import { MenuCover } from "./menu-view"

type EditorProps = {
  inventory: InventoryExport
  draft: MenuDraft
  update: (patch: Partial<MenuDraft>) => void
  changeProduct: (id: string, patch: Partial<Product>) => void
  addCsv: (products: Product[]) => boolean
  importInventory: (payload: InventoryExport, selected: ReadonlySet<string>) => boolean
}

function PdfFields({ draft, update }: Pick<EditorProps, "draft" | "update">) {
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  return (
    <Card>
      <CardHeader><CardTitle>Archivo de la carta</CardTitle><CardDescription>Usa el mismo PDF para cualquiera de los dos formatos.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <MenuField label="Archivo PDF" hint={`Hasta 10 MB y ${MAX_PDF_PAGES} páginas.`}>
          {(id, descriptionId) => <Input id={id} aria-describedby={descriptionId} accept="application/pdf,.pdf" type="file" disabled={busy}
            onChange={async event => {
              const file = event.currentTarget.files?.[0]
              event.currentTarget.value = ""
              if (!file) return
              setError("")
              setBusy(true)
              try {
                if (file.size > MAX_PDF_SIZE || !(await file.slice(0, 5).text()).startsWith("%PDF-")) {
                  throw new Error("Selecciona un PDF válido de hasta 10 MB.")
                }
                const data = (await readDataUrl(file)).split(",")[1]
                const { openMenuPdf } = await import("@/lib/koda-menu/pdf")
                const request = openMenuPdf(data)
                try {
                  const document = await request.promise
                  if (document.numPages > MAX_PDF_PAGES) throw new Error(`El PDF debe tener ${MAX_PDF_PAGES} páginas o menos.`)
                } finally {
                  await request.destroy()
                }
                update({ pdf: { name: file.name.slice(0, 255), data } })
              } catch (error) {
                setError(error instanceof Error && !["InvalidPDFException", "PasswordException", "UnknownErrorException"].includes(error.name)
                  ? error.message : "No se pudo abrir el PDF. Prueba con un archivo sin contraseña.")
              } finally {
                setBusy(false)
              }
            }} />}
        </MenuField>
        {busy ? <p role="status" className="text-sm text-muted-foreground">Revisando PDF…</p> : null}
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        {draft.pdf ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted p-3">
          <p className="min-w-0 break-all text-sm font-medium">{draft.pdf.name}</p>
          <Button variant="outline" disabled={busy} onClick={() => update({ pdf: null })}>Quitar PDF</Button>
        </div> : null}
        {draft.format === "continuous" ? (
          <MenuField label={`Separación entre páginas · ${draft.gap} px`}>
            {id => <Input id={id} type="range" min={0} max={48} step={4} value={draft.gap}
              className="max-w-xs accent-primary" onChange={event => update({ gap: event.currentTarget.valueAsNumber })} />}
          </MenuField>
        ) : null}
      </CardContent>
    </Card>
  )
}

function PriceField({ price, onChange }: { price: number; onChange: (price: number) => void }) {
  const [input, setInput] = useState<string>()
  return (
    <MenuField label="Precio (MXN)">
      {id => <Input id={id} type="number" inputMode="decimal" min={0} max={999999} step="0.01" placeholder="145.00" value={input ?? String(price)} onChange={event => {
        const field = event.currentTarget
        setInput(field.value)
        if (field.value && field.validity.valid) onChange(field.valueAsNumber)
      }} onBlur={() => setInput(undefined)} />}
    </MenuField>
  )
}

function ProductFields({ product, categories, onChange, onDelete }: { product: Product; categories: string[]; onChange: (patch: Partial<Product>) => void; onDelete: () => void }) {
  return (
    <Card>
      <CardHeader><CardTitle>{product.name || "Nuevo platillo"}</CardTitle><CardDescription>Ficha que se muestra al comensal.</CardDescription></CardHeader>
      <CardContent className="space-y-4">
        <MenuField label="Nombre del platillo">
          {id => <Input id={id} maxLength={100} placeholder="Ej. Tacos de barbacoa" value={product.name} onChange={event => onChange({ name: event.currentTarget.value })} />}
        </MenuField>
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <MenuField label="Categoría" hint="Escribe una nueva o usa una existente.">
            {(id, descriptionId) => <>
              <Input id={id} aria-describedby={descriptionId} list={`${id}-options`} maxLength={60} placeholder="Ej. De la cocina" value={product.category} onChange={event => onChange({ category: event.currentTarget.value })} />
              <datalist id={`${id}-options`}>{categories.map(category => <option key={category} value={category} />)}</datalist>
            </>}
          </MenuField>
          <PriceField price={product.price} onChange={price => onChange({ price })} />
        </div>
        <MenuField label="Descripción">
          {id => <Textarea id={id} maxLength={600} placeholder="Ej. Tres tacos con cebolla, cilantro y salsa tatemada." value={product.description} onChange={event => onChange({ description: event.currentTarget.value })} />}
        </MenuField>
        <PhotoFields label="Fotos del platillo" photos={product.photos} onChange={photos => onChange({ photos })} />
        <MenuField label="Presentación de foto" hint="Las fotos PNG o WebP con transparencia conservan su recorte.">
          {(id, descriptionId) => <Select value={product.photoStyle} onValueChange={value => onChange({ photoStyle: value as Product["photoStyle"] })}>
            <SelectTrigger id={id} aria-describedby={descriptionId} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent className="koda-admin-light">
              <SelectItem value="cover">Llenar el marco</SelectItem>
              <SelectItem value="contain">Mostrar foto completa o recorte transparente</SelectItem>
            </SelectContent>
          </Select>}
        </MenuField>
        <Button variant="outline" onClick={onDelete} className="text-destructive">Quitar platillo</Button>
      </CardContent>
    </Card>
  )
}

export function MenuEditor({ inventory, draft, update, changeProduct, addCsv, importInventory }: EditorProps) {
  const [selectedId, setSelectedId] = useState<string>()
  const [filter, setFilter] = useState("")
  const product = draft.products.find(item => item.id === selectedId) ?? draft.products[0]
  const categories = [...new Set(draft.products.map(item => item.category.trim()).filter(Boolean))]
  const filtered = draft.products.filter(item => `${item.name} ${item.category}`.toLowerCase().includes(filter.trim().toLowerCase()))
  return (
    <div className="space-y-4">
      {draft.format === "digital" ? (
        <>
          <div className="grid items-start gap-4 md:grid-cols-[minmax(210px,0.7fr)_minmax(0,1.3fr)]">
            <Card className="gap-4">
              <CardHeader><CardTitle>Platillos</CardTitle><CardDescription>{draft.products.length} en la carta</CardDescription></CardHeader>
              <CardContent className="space-y-3">
                {draft.products.length ? <Input aria-label="Buscar platillos" placeholder="Buscar platillos…" value={filter} onChange={event => setFilter(event.currentTarget.value)} /> : null}
                <ul className="max-h-72 space-y-1 overflow-y-auto p-0.5">
                  {filtered.map(item => (
                    <li key={item.id}>
                      <button type="button" aria-current={product?.id === item.id ? "true" : undefined}
                        className={cn("w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          product?.id === item.id ? "bg-accent text-accent-foreground" : "hover:bg-muted")}
                        onClick={() => setSelectedId(item.id)}>
                        <span className="block break-words font-medium">{item.name || "Platillo sin nombre"}</span>
                        <span className="text-xs text-muted-foreground">{item.category || "Sin categoría"} · {mxn.format(item.price)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
                {draft.products.length && !filtered.length ? <p className="text-sm text-muted-foreground">No hay coincidencias.</p> : null}
                <Button variant="outline" disabled={draft.products.length >= 150} onClick={() => {
                  const next = newProduct(product?.category)
                  update({ products: [...draft.products, next] })
                  setFilter("")
                  setSelectedId(next.id)
                }}><Plus aria-hidden /> Agregar platillo</Button>
              </CardContent>
            </Card>
            {product ? <ProductFields key={product.id} product={product} categories={categories}
              onChange={patch => changeProduct(product.id, patch)}
              onDelete={() => update({ products: draft.products.filter(item => item.id !== product.id) })} />
              : <Card><CardHeader><CardTitle>Agrega tu primer platillo</CardTitle><CardDescription>También puedes importar un CSV o elegir productos del inventario.</CardDescription></CardHeader></Card>}
          </div>
          <MenuImport inventory={inventory} onCsv={addCsv} onInventory={importInventory} />
        </>
      ) : <PdfFields draft={draft} update={update} />}
    </div>
  )
}

export function MenuDesign({ draft, update }: Pick<EditorProps, "draft" | "update">) {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Identidad de la carta</CardTitle><CardDescription>Estos datos aparecen en la página pública de tu restaurante.</CardDescription></CardHeader>
        <CardContent className="space-y-5">
          <MenuField label="Texto de portada">
            {id => <Input id={id} maxLength={200} placeholder="Ej. Cocina mexicana de temporada" value={draft.intro} onChange={event => update({ intro: event.currentTarget.value })} />}
          </MenuField>
          <BrandColorField value={draft.accent} onChange={accent => update({ accent })} />
          <PhotoFields label="Carrusel de portada" photos={draft.gallery} onChange={gallery => update({ gallery })} />
        </CardContent>
      </Card>
      <section aria-label="Vista previa de la portada" className="min-w-0 space-y-4 rounded-2xl border bg-background p-4 sm:p-6 lg:sticky lg:top-24">
        <p className="text-sm font-medium text-muted-foreground">Así queda</p>
        <div className="overflow-hidden rounded-2xl border bg-card shadow-sm"><MenuCover menu={draft} preview /></div>
      </section>
    </div>
  )
}

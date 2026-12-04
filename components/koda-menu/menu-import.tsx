"use client"

import { useState } from "react"
import { Download, Package, Upload } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { saveFile } from "@/lib/koda-menu/files"
import { csvTemplate, readMenuCsv, type InventoryExport } from "@/lib/koda-menu/import"
import { mxn, type Product } from "@/lib/koda-menu/model"
import { MenuField } from "./menu-fields"

export function MenuImport({ inventory, onCsv, onInventory }: {
  inventory: InventoryExport
  onCsv: (products: Product[]) => boolean
  onInventory: (payload: InventoryExport, selected: ReadonlySet<string>) => boolean
}) {
  const [mode, setMode] = useState<"csv" | "inventory">()
  const [csv, setCsv] = useState<{ products: Product[]; errors: string[] }>()
  const [selected, setSelected] = useState(new Set<string>())
  const [busy, setBusy] = useState(false)

  function close() {
    setMode(undefined)
    setCsv(undefined)
    setSelected(new Set())
  }

  return (
    <Card className="gap-4">
      <CardHeader><CardTitle>Importar platillos</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button variant={mode === "csv" ? "secondary" : "outline"} aria-pressed={mode === "csv"} disabled={busy} onClick={() => setMode("csv")}><Upload aria-hidden /> Importar CSV</Button>
          <Button variant={mode === "inventory" ? "secondary" : "outline"} aria-pressed={mode === "inventory"} disabled={busy} onClick={() => setMode("inventory")}><Package aria-hidden /> Inventario Koda</Button>
        </div>
        {mode === "csv" ? (
          <div className="space-y-3 border-t pt-4">
            <Button variant="outline" onClick={() => saveFile(new Blob([csvTemplate], { type: "text/csv;charset=utf-8" }), "plantilla-koda-menu.csv")}>
              <Download aria-hidden /> Descargar plantilla
            </Button>
            <MenuField label="Archivo CSV" hint="Usa la plantilla. Los precios se expresan en pesos mexicanos.">
              {(id, descriptionId) => <Input id={id} aria-describedby={descriptionId} type="file" accept=".csv,text/csv" disabled={busy} onChange={async event => {
                const file = event.currentTarget.files?.[0]
                event.currentTarget.value = ""
                if (!file) return
                setBusy(true)
                setCsv(undefined)
                try {
                  if (file.size > 200_000) throw new Error("El CSV debe pesar menos de 200 KB.")
                  setCsv(readMenuCsv(await file.text()))
                } catch (error) {
                  setCsv({ products: [], errors: [error instanceof Error ? error.message : "No se pudo leer el archivo CSV."] })
                } finally {
                  setBusy(false)
                }
              }} />}
            </MenuField>
            {csv?.errors.length ? <ul className="max-h-40 space-y-1 overflow-y-auto text-sm text-destructive" role="alert">
              {csv.errors.map(error => <li key={error}>{error}</li>)}
            </ul> : null}
            {csv?.products.length && !csv.errors.length ? (
              <div className="space-y-3">
                <ul className="max-h-40 divide-y overflow-y-auto rounded-lg border px-3">
                  {csv.products.map(product => <li key={product.id} className="flex justify-between gap-2 py-2 text-sm">
                    <span>{product.name} <span className="text-muted-foreground">· {product.category}</span></span>
                    <span>{mxn.format(product.price)}</span>
                  </li>)}
                </ul>
                <Button onClick={() => { if (onCsv(csv.products)) close() }}>Agregar {csv.products.length} al borrador</Button>
              </div>
            ) : null}
          </div>
        ) : null}
        {mode === "inventory" ? (
          <div className="space-y-3 border-t pt-4">
            <p className="text-sm text-muted-foreground">Inventario de ejemplo. Elige los productos que quieres agregar o actualizar en el borrador.</p>
            <ul className="space-y-1">
              {inventory.items.map((item, index) => (
                <li key={item.id} className="flex min-h-11 items-center gap-3 rounded-lg border px-3">
                  <Checkbox id={`inventario-${index}`} checked={selected.has(item.id)} onCheckedChange={checked => setSelected(current => {
                    const next = new Set(current)
                    if (checked) next.add(item.id)
                    else next.delete(item.id)
                    return next
                  })} />
                  <Label htmlFor={`inventario-${index}`} className="flex min-h-11 flex-1 justify-between gap-2">
                    <span>{item.name}</span><span className="tabular-nums">{mxn.format(item.price)}</span>
                  </Label>
                </li>
              ))}
            </ul>
            <Button disabled={!selected.size} onClick={() => { if (onInventory(inventory, selected)) close() }}>Traer {selected.size || ""} al borrador</Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

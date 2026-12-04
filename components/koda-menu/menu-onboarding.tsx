"use client"

import { useState } from "react"
import Image from "next/image"
import { ArrowRight, BookOpen, FileText, Utensils } from "lucide-react"
import { ProgressSteps } from "@/components/onboarding/barra-de-pasos"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import type { MenuExample } from "@/lib/koda-menu/examples"
import { getPublication, type MenuDraft } from "@/lib/koda-menu/model"
import { MenuField } from "./menu-fields"
import { MenuView } from "./menu-view"

const steps = [
  { id: "format", etiqueta: "Formato", obligatorio: true },
  { id: "business", etiqueta: "Datos", obligatorio: true },
]

const formats = [
  { value: "digital", label: "Menú digital", description: "Organiza tus platillos por categoría y agrega fotos.", icon: Utensils },
  { value: "continuous", label: "PDF continuo", description: "Muestra las páginas en una columna.", icon: FileText },
  { value: "book", label: "PDF libro", description: "Presenta una página a la vez con vuelta de página.", icon: BookOpen },
] as const

export function MenuOnboarding({ examples, onContinue }: {
  examples: MenuExample[]
  onContinue: (format: MenuDraft["format"], name: string) => void
}) {
  const [format, setFormat] = useState<MenuDraft["format"]>()
  const [step, setStep] = useState("format")
  const [name, setName] = useState("")
  const preview = examples.find(item => item.draft.format === (format ?? "digital"))
  const choosing = step === "format"

  return (
    <main className="koda-admin-light min-h-screen bg-background p-4 sm:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <header className="space-y-4">
          <p className="flex items-center justify-center gap-2 text-sm font-semibold">
            <Image src="/koda-menu/logo.svg" width={32} height={32} loading="eager" alt="" /> Koda Menu
          </p>
          <ProgressSteps steps={steps} current={step} />
        </header>
        <div className="grid items-start gap-5 md:grid-cols-2">
          <Card key={step} className="menu-section-enter">
            <CardHeader>
              <h1 id="menu-format-title" className="text-2xl font-semibold tracking-tight">{choosing ? "Elige el formato de tu carta" : "Identifica tu negocio"}</h1>
              <CardDescription>{choosing ? "Tu negocio tendrá una carta activa." : "Este nombre aparecerá en la carta pública."}</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-5" onSubmit={event => {
                event.preventDefault()
                if (choosing && format) setStep("business")
                else if (format && name.trim()) onContinue(format, name.trim())
              }}>
                {choosing ? (
                  <RadioGroup aria-labelledby="menu-format-title" value={format ?? ""} onValueChange={value => setFormat(value as MenuDraft["format"])}>
                    {formats.map(({ value, label, description, icon: Icon }) => (
                      <label key={value} className="flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-4 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-accent hover:bg-muted">
                        <RadioGroupItem value={value} aria-labelledby={`menu-format-${value}`} aria-describedby={`menu-format-${value}-description`} />
                        <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                        <span>
                          <span id={`menu-format-${value}`} className="block font-semibold">{label}</span>
                          <span id={`menu-format-${value}-description`} className="block text-sm text-muted-foreground">{description}</span>
                        </span>
                      </label>
                    ))}
                  </RadioGroup>
                ) : (
                  <MenuField label="Nombre del restaurante">
                    {id => <Input id={id} maxLength={80} value={name} placeholder="Ej. Casa Maguey" onChange={event => setName(event.currentTarget.value)} />}
                  </MenuField>
                )}
                <div className="flex flex-wrap gap-2">
                  {!choosing ? <Button type="button" variant="outline" onClick={() => setStep("format")}>Volver</Button> : null}
                  <Button type="submit" disabled={choosing ? !format : !name.trim()}>
                    {choosing ? "Continuar" : "Continuar a Editar"} <ArrowRight aria-hidden />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
          {preview ? (
            <section aria-label="Vista previa del formato" className="min-w-0 space-y-2">
              <p className="text-sm font-medium text-muted-foreground">Vista previa · {preview.label}</p>
              <div className="max-h-[68vh] overflow-y-auto rounded-2xl">
                <MenuView key={preview.id} menu={getPublication({ ...preview.draft, name: name.trim() || preview.draft.name })} />
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </main>
  )
}

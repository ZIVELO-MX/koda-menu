"use client"

import { useState } from "react"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import type { MenuBusiness, MenuDraft } from "@/lib/koda-menu/model"
import { PdfFields } from "./menu-editor"

export function MenuOnboarding({ businessName, brand, onContinue }: {
  businessName: string
  brand?: MenuBusiness
  onContinue: (pdf: NonNullable<MenuDraft["pdf"]>) => void
}) {
  const [pdf, setPdf] = useState<MenuDraft["pdf"]>(null)

  return (
    <main className="koda-admin-light grid min-h-screen place-items-center bg-background p-5">
      <div className="w-full max-w-lg space-y-5">
        <header className="space-y-1">
          {brand && <div className="mb-3 flex items-center gap-3">
            {brand.logoUrl && <img src={brand.logoUrl} alt="" className="size-12 rounded-lg object-contain" referrerPolicy="no-referrer" />}
            <span aria-hidden className="size-5 rounded-full border" style={{ backgroundColor: brand.brandColor }} />
          </div>}
          <p className="text-sm font-medium text-muted-foreground">{businessName}</p>
          <h1 className="text-3xl font-semibold tracking-tight">Configura tu carta</h1>
        </header>
        <PdfFields onboarding draft={{ pdf, format: "continuous", gap: 16 }}
          update={patch => { if (patch.pdf !== undefined) setPdf(patch.pdf) }} />
        <Button className="w-full sm:w-auto" disabled={!pdf} onClick={() => { if (pdf) onContinue(pdf) }}>
          Continuar a vista previa <ArrowRight aria-hidden />
        </Button>
      </div>
    </main>
  )
}

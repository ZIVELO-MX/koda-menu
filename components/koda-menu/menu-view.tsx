"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { mxn, type Product, type PublishedMenu } from "@/lib/koda-menu/model"

import { PublicAnnouncement } from "./menu-announcement"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { MenuSkeleton } from "./menu-skeleton"

const PdfMenu = dynamic(() => import("./pdf-menu"), {
  ssr: false,
  loading: () => <MenuSkeleton pdf />,
})

export function PhotoCarousel({ photos, name, contain }: { photos: string[]; name: string; contain?: boolean }) {
  const [index, setIndex] = useState(0)
  const current = Math.min(index, photos.length - 1)
  if (current < 0) return null
  return (
    <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-muted" role="group" aria-label={`Fotos de ${name}`}>
      <Image key={photos[current]} src={photos[current]} alt={`${name} · foto ${current + 1}`} loading="eager" unoptimized fill sizes="(max-width: 720px) 100vw, 700px"
        className={`motion-safe:animate-[menu-photo-in_240ms_ease-out] ${contain ? "object-contain p-3" : "object-cover"}`} />
      {photos.length > 1 ? (
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <Button variant="outline" size="icon" aria-label="Foto anterior" onClick={() => setIndex((current + photos.length - 1) % photos.length)}><ChevronLeft aria-hidden /></Button>
          <span className="rounded-full bg-card px-3 py-1 text-xs text-foreground tabular-nums shadow-sm" aria-live="polite">{current + 1} / {photos.length}</span>
          <Button variant="outline" size="icon" aria-label="Foto siguiente" onClick={() => setIndex((current + 1) % photos.length)}><ChevronRight aria-hidden /></Button>
        </div>
      ) : null}
    </div>
  )
}

function ProductDetails({ product }: { product: Product }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" className="mt-1 self-start px-2 text-sm">Ver detalle<span className="sr-only"> de {product.name}</span></Button>
      </DialogTrigger>
      <DialogContent className="forced-light max-h-[90dvh] overflow-y-auto">
        <DialogTitle>{product.name}</DialogTitle>
        <DialogDescription>{product.description || product.category}</DialogDescription>
        <PhotoCarousel name={product.name} photos={product.photos} contain={product.photoStyle === "contain"} />
        <p className="font-semibold">{mxn.format(product.price)}</p>
      </DialogContent>
    </Dialog>
  )
}

function DigitalMenu({ products, accent }: { products: Product[]; accent: string }) {
  const groups = new Map<string, Product[]>()
  for (const product of products) {
    const category = product.category.trim() || "Sin categoría"
    const group = groups.get(category) ?? []
    group.push(product)
    groups.set(category, group)
  }
  const sections = [...groups]
  return (
    <>
      <nav aria-label="Categorías" className="sticky top-0 z-10 flex flex-wrap gap-2 border-y bg-card/95 px-4 py-3 backdrop-blur sm:px-8">
        {sections.map(([category], index) => <Button key={category} asChild variant="outline" className="min-h-10"><a href={`#categoria-${index}`} onClick={event => {
          event.preventDefault()
          const section = event.currentTarget.closest("[data-menu-view]")?.querySelector(`[data-category="${index}"]`)
          section?.scrollIntoView({ block: "start", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })
        }}>{category}</a></Button>)}
      </nav>
      <div className="space-y-8 p-4 sm:p-8">
        {sections.map(([category, items], index) => (
          <section key={category} data-category={index} className="scroll-mt-32 space-y-3">
            <h2 className="border-l-4 pl-3 text-xl font-semibold tracking-tight" style={{ borderColor: accent }}>{category}</h2>
            <div className="grid gap-3 @xl:grid-cols-2">
              {items.map((product, itemIndex) => (
                <article key={`${product.id}-${itemIndex}`} className="flex min-w-0 items-start gap-3 rounded-xl border bg-card p-3">
                  {product.photos[0] ? <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                    <Image src={product.photos[0]} alt="" unoptimized fill sizes="80px" className={product.photoStyle === "contain" ? "object-contain p-1" : "object-cover"} />
                  </div> : null}
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <h3 className="font-semibold break-words">{product.name || "Platillo sin nombre"}</h3>
                      <span className="text-sm font-semibold tabular-nums">{mxn.format(product.price)}</span>
                    </div>
                    {product.description ? <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{product.description}</p> : null}
                    <ProductDetails product={product} />
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}
        {sections.length === 0 ? <p className="text-muted-foreground">Todavía no hay platillos.</p> : null}
      </div>
    </>
  )
}

export function MenuCover({ menu, preview = false, compact = false }: {
  menu: Pick<PublishedMenu, "name" | "intro" | "accent" | "gallery" | "logoUrl" | "coverMark" | "coverMarkShape">
  preview?: boolean
  compact?: boolean
}) {
  const Heading = preview ? "h2" : "h1"
  const mark = menu.coverMark ?? (menu.logoUrl ? "logo" : "none")
  const Icon = mark !== "none" && mark !== "logo" ? getCardIcon(mark)?.Icon : undefined
  const logo = mark === "logo" ? menu.logoUrl : undefined
  const rectangular = menu.coverMarkShape === "rectangle"

  return (
    <header className={compact ? "space-y-4 rounded-t-2xl border-t-2 px-3 py-2 @min-[560px]:border-t-4 @min-[560px]:px-8 @min-[560px]:py-6" : "space-y-4 rounded-t-2xl border-t-4 px-4 py-6 sm:px-8"} style={{ borderColor: menu.accent }}>
      <div className="flex items-stretch gap-3">
        {Icon || logo ? (
          <div data-menu-cover-mark className={`relative shrink-0 overflow-hidden rounded-lg ${rectangular ? (compact ? "w-14 @min-[560px]:w-24" : "w-24") : (compact ? "w-9 @min-[560px]:w-14" : "w-14")}`}
            style={Icon ? { color: menu.accent, backgroundColor: `${menu.accent}19` } : undefined}>
            {logo ? <Image src={logo} alt="" unoptimized fill sizes={rectangular ? "96px" : "56px"} className="object-contain" /> : null}
            {Icon ? <div className="absolute inset-0 grid place-items-center"><Icon className="size-1/2 max-h-8 max-w-8" aria-hidden /></div> : null}
          </div>
        ) : null}
        <div className="min-w-0 break-words">
          <Heading className={compact ? "truncate text-base font-semibold tracking-tight @min-[560px]:text-4xl" : preview ? "text-2xl font-semibold tracking-tight" : "text-3xl font-semibold tracking-tight sm:text-4xl"}>{menu.name || "Tu restaurante"}</Heading>
          {menu.intro ? <p className={compact ? "truncate text-xs text-muted-foreground @min-[560px]:mt-1 @min-[560px]:text-base" : "mt-1 text-muted-foreground"}>{menu.intro}</p> : null}
        </div>
      </div>
      {menu.gallery.length ? <div className={compact ? "hidden @min-[560px]:block" : undefined}><PhotoCarousel photos={menu.gallery} name={menu.name} /></div> : null}
    </header>
  )
}

export function MenuView({ menu, publicView = false }: { menu: PublishedMenu; publicView?: boolean }) {
  return (
    <div data-menu-view className="@container min-w-0 rounded-2xl border bg-background text-foreground shadow-sm">
      <MenuCover menu={menu} compact={menu.format !== "digital"} />
      {publicView && menu.announcement?.enabled ? <PublicAnnouncement key={menu.announcement.id} announcement={menu.announcement} /> : null}
      {menu.format === "digital"
        ? <DigitalMenu products={menu.products} accent={menu.accent} />
        : <div className="border-t px-1.5 py-3 @min-[560px]:p-8">
          <PdfMenu key={menu.pdf.data} data={menu.pdf.data} gap={menu.gap} pageBorder={menu.pageBorder} pageRadius={menu.pageRadius} pageWidth={menu.pageWidth} format={menu.format} />
        </div>}
      {publicView ? <footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground">Publicado con Koda Menú</footer> : null}
    </div>
  )
}

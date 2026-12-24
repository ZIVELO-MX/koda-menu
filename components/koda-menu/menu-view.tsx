"use client"

import { useCallback, useMemo, useRef, useState } from "react"
import dynamic from "next/dynamic"
import Image from "next/image"
import { ChevronLeft, ChevronRight, Utensils } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { getCoverVisibility, menuPdfSource, mxn, type Product, type PublishedMenu } from "@/lib/koda-menu/model"

import { PublicAnnouncement } from "./announcement-dialog"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { MenuCoverPattern } from "./menu-cover-pattern"
import { coverLogoCorners, resolveCoverIconShape } from "./menu-cover-shape"
import { MenuLoader, MenuLoaderBrand } from "./menu-loader"
import { PdfPageImages } from "./pdf-page-images"

const PdfMenu = dynamic(() => import("./pdf-menu"), {
  ssr: false,
  loading: () => <MenuLoader />,
})

export function PhotoCarousel({ photos: allPhotos, name, contain }: { photos: string[]; name: string; contain?: boolean }) {
  // Una foto que no carga se quita del carrusel; si fallan todas, el carrusel no se muestra.
  const [failed, setFailed] = useState<string[]>([])
  const photos = useMemo(() => allPhotos.filter(photo => !failed.includes(photo)), [allPhotos, failed])
  const [selection, setSelection] = useState({ photos: allPhotos, index: 0 })
  const swipeStart = useRef<{ id: number; x: number; y: number } | null>(null)
  const current = Math.min(selection.photos === allPhotos ? selection.index : 0, photos.length - 1)
  const setIndex = (index: number) => setSelection({ photos: allPhotos, index })
  if (current < 0) return null
  return (
    <div className="relative aspect-video touch-pan-y touch-pinch-zoom overflow-hidden rounded-xl bg-muted" role="group" aria-label={`Fotos de ${name}`}
      onTouchStart={event => {
        const finger = event.touches[0]
        swipeStart.current = event.touches.length === 1 && photos.length > 1
          ? { id: finger.identifier, x: finger.clientX, y: finger.clientY } : null
      }}
      onTouchCancel={() => { swipeStart.current = null }}
      onTouchEnd={event => {
        const start = swipeStart.current
        swipeStart.current = null
        if (!start || photos.length < 2 || event.touches.length) return
        const finger = event.changedTouches[0]
        if (finger.identifier !== start.id) return
        const x = finger.clientX - start.x
        const y = finger.clientY - start.y
        if (Math.abs(x) >= 40 && Math.abs(x) > Math.abs(y)) {
          setIndex((current + (x < 0 ? 1 : photos.length - 1)) % photos.length)
        }
      }}>
      <Image key={photos[current]} src={photos[current]} alt={`${name} · foto ${current + 1}`} loading="eager" unoptimized fill sizes="(max-width: 720px) 100vw, 700px"
        onError={() => setFailed(urls => [...urls, photos[current]])}
        className={`motion-safe:animate-[menu-photo-in_240ms_ease-out] ${contain ? "object-contain p-3" : "object-cover"}`} />
      {photos.length > 1 ? (
        <>
          <div className="pointer-events-none absolute inset-x-2 top-1/2 flex -translate-y-1/2 items-center justify-between">
            <Button variant="outline" size="icon" className="pointer-events-auto" aria-label="Foto anterior" onClick={() => setIndex((current + photos.length - 1) % photos.length)}><ChevronLeft aria-hidden /></Button>
            <Button variant="outline" size="icon" className="pointer-events-auto" aria-label="Foto siguiente" onClick={() => setIndex((current + 1) % photos.length)}><ChevronRight aria-hidden /></Button>
          </div>
          <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/70 px-3 py-1 text-xs tabular-nums text-white" aria-live="polite">
            {current + 1} / {photos.length}
          </span>
        </>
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
  menu: Pick<PublishedMenu, "name" | "intro" | "accent" | "gallery" | "logoUrl" | "coverMark" | "coverMarkShape" | "coverIconShape" | "coverVisibility">
  preview?: boolean
  compact?: boolean
}) {
  const Heading = preview ? "h2" : "h1"
  const visibility = getCoverVisibility(menu)
  const [failedLogo, setFailedLogo] = useState<string>()
  const logoUrl = visibility.logo ? menu.logoUrl : undefined
  const logo = logoUrl !== failedLogo ? logoUrl : undefined
  const selectedIcon = getCardIcon(menu.coverMark)?.Icon
  // Sin logo que mostrar, el mismo ícono de restaurante que usa el loader.
  const Icon = logoUrl ? (logo ? undefined : Utensils) : visibility.icon ? selectedIcon : undefined
  const logoShape = menu.coverMarkShape ?? "square"
  const accent = visibility.color ? menu.accent : undefined
  const rectangularLogo = menu.coverMarkShape === "rectangle"
  const iconShape = resolveCoverIconShape(logoUrl ? menu.coverMarkShape : menu.coverIconShape)
  const markWidth = (rectangular: boolean) => rectangular
    ? (compact ? "w-14 @min-[560px]:w-24" : "w-24")
    : (compact ? "w-9 @min-[560px]:w-14" : "w-14")

  return (
    <header className={compact ? "space-y-4 rounded-t-2xl border-t-2 px-3 py-2 @min-[560px]:border-t-4 @min-[560px]:px-8 @min-[560px]:py-6" : "space-y-4 rounded-t-2xl border-t-4 px-4 py-6 sm:px-8"} style={{ borderColor: accent }}>
      <div className="flex items-stretch gap-3">
        {logo ? (
          <div data-menu-cover-mark className={`relative shrink-0 overflow-hidden ${coverLogoCorners[logoShape]} ${rectangularLogo ? markWidth(true) : compact ? "size-9 self-center @min-[560px]:size-14" : "size-14 self-center"}`}>
            <Image src={logo} alt="" unoptimized fill sizes={rectangularLogo ? "96px" : "56px"} className="object-contain" onError={() => setFailedLogo(logo)} />
          </div>
        ) : null}
        {Icon ? (
          <div data-menu-cover-mark className={`relative shrink-0 self-center overflow-hidden bg-muted text-muted-foreground ${coverLogoCorners[iconShape]} ${markWidth(false)} aspect-square`}
            style={accent ? { color: accent, backgroundColor: `${accent}19` } : undefined}>
            <div className="absolute inset-0 grid place-items-center"><Icon className="size-1/2 max-h-8 max-w-8" aria-hidden /></div>
          </div>
        ) : null}
        <div className="min-w-0 break-words">
          <Heading className={compact ? "text-base leading-tight font-semibold tracking-tight @min-[560px]:text-4xl @min-[560px]:leading-tight" : preview ? "text-2xl font-semibold tracking-tight" : "text-3xl font-semibold tracking-tight sm:text-4xl"}>{menu.name || "Tu restaurante"}</Heading>
          {visibility.intro && menu.intro ? <p className={compact ? "truncate text-xs text-muted-foreground @min-[560px]:mt-1 @min-[560px]:text-base" : "mt-1 text-muted-foreground"}>{menu.intro}</p> : null}
        </div>
      </div>
      {visibility.gallery && menu.gallery.length ? <PhotoCarousel photos={menu.gallery} name={menu.name} /> : null}
    </header>
  )
}

export function MenuView({ menu, publicView = false }: {
  menu: PublishedMenu
  publicView?: boolean
}) {
  // El anuncio espera a que la primera página sea visible; si la carta falla, no se abre.
  const [pageReady, setPageReady] = useState(false)
  const showFirstPage = useCallback(() => setPageReady(true), [])
  const pages = menu.format !== "digital" && "url" in menu.pdf ? menu.pdf.pages : undefined
  const visibility = getCoverVisibility(menu)
  const accent = visibility.color ? menu.accent : undefined
  const patternMode = menu.coverMarkMode ?? (visibility.icon && !visibility.logo ? "icon" : "logo")
  const patternLogo = menu.coverPattern && patternMode === "logo" ? menu.logoUrl : undefined
  const patternIcon = menu.coverPattern && patternMode === "icon" ? getCardIcon(menu.coverMark)?.Icon : undefined
  const loaderLogo = visibility.logo ? menu.logoUrl : patternLogo
  const loaderBrand = useMemo(() => ({ logo: loaderLogo, accent }), [loaderLogo, accent])

  return (
    <div data-menu-view className={`@container min-w-0 border bg-background text-foreground ${publicView ? "rounded-t-2xl border-b-0" : "rounded-2xl shadow-sm"}`}>
      <MenuCover menu={menu} compact={menu.format !== "digital"} />
      {publicView && menu.announcement?.enabled && (menu.format === "digital" || pageReady) ? <PublicAnnouncement key={menu.announcement.id} announcement={menu.announcement} /> : null}
      <div className="relative isolate">
        <MenuCoverPattern logo={patternLogo} icon={patternIcon} accent={accent} />
        {menu.format === "digital"
          ? <DigitalMenu products={menu.products} accent={accent ?? "var(--border)"} />
          : <div className={`border-t py-3 @min-[560px]:p-8 ${patternLogo || patternIcon ? "px-3" : "px-1.5"}`}>
            <MenuLoaderBrand value={loaderBrand}>{pages && menu.format !== "book"
              ? <PdfPageImages pages={pages} format={menu.format} gap={menu.gap} pageBorder={menu.pageBorder} pageRadius={menu.pageRadius} pageWidth={menu.pageWidth} pageButtons={menu.pageButtons} onReady={showFirstPage} />
              : <PdfMenu key={menuPdfSource(menu.pdf)} data={menuPdfSource(menu.pdf)} gap={menu.gap} pageBorder={menu.pageBorder} pageRadius={menu.pageRadius} pageWidth={menu.pageWidth} pageButtons={menu.pageButtons} format={menu.format} onReady={showFirstPage} />}</MenuLoaderBrand>
          </div>}
      </div>
      {publicView ? (
        <footer className="flex items-center justify-center gap-1.5 px-3 pt-1 pb-2 text-xs text-muted-foreground">
          <Image src="/koda-menu/logo.svg" alt="" width={16} height={16} />
          <span>Publicado con <span className="font-semibold text-foreground">Koda Menú</span></span>
        </footer>
      ) : null}
    </div>
  )
}

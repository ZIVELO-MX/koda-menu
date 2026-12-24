"use client"

import { createContext, useContext, useState } from "react"
import Image from "next/image"
import { Utensils } from "lucide-react"
import { cn } from "@/lib/utils"

type LoaderBrand = { logo?: string | null; accent?: string }

/** Marca del negocio que usan los loaders dentro de la carta. */
export const MenuLoaderBrand = createContext<LoaderBrand>({})

export function MenuLoader({ className }: { className?: string }) {
  const { logo, accent } = useContext(MenuLoaderBrand)
  const [failedLogo, setFailedLogo] = useState<string>()
  return (
    <div role="status" className={cn("menu-loader grid aspect-[3/4] w-full place-items-center rounded-sm bg-white", className)}>
      <div className="flex w-32 flex-col items-center gap-5">
        <div className="menu-loader-mark grid h-20 w-full place-items-center">
          {logo && logo !== failedLogo
            ? <div className="relative size-full"><Image src={logo} alt="" unoptimized fill sizes="128px" loading="eager" className="object-contain" onError={() => setFailedLogo(logo)} /></div>
            : <Utensils className="size-12 text-muted-foreground" strokeWidth={1.5} aria-hidden />}
        </div>
        <div className="h-1 w-20 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="menu-loader-bar h-full w-2/5 rounded-full bg-primary" style={accent ? { backgroundColor: accent } : undefined} />
        </div>
        <span className="sr-only">Cargando la carta</span>
      </div>
    </div>
  )
}

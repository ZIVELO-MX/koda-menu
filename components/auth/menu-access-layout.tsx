import type { ReactNode } from "react"
import Image from "next/image"
import { CheckCircle2, QrCode } from "lucide-react"

const features = [
  "Publica la carta de tu negocio en PDF.",
  "Comparte el mismo QR cuando actualices tu carta.",
]

function MenuWordmark() {
  return (
    <div className="inline-flex min-h-11 items-center gap-2 font-semibold">
      <Image src="/koda-menu/logo.svg" alt="" width={36} height={36} />
      <span>Koda Menu</span>
    </div>
  )
}

export function MenuAccessLayout({ children }: { children: ReactNode }) {
  return (
    <main className="forced-light landing grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-[#17130f] text-white lg:flex"
        style={{ backgroundImage: "radial-gradient(ellipse at 8% 0%, #472819 0%, #17130f 57%, #0e0b08 100%)" }}>
        <div className="relative ml-auto flex w-full max-w-2xl flex-col justify-between gap-10 p-10 xl:p-14">
          <MenuWordmark />
          <div className="space-y-7">
            <div className="space-y-4">
              <p className="max-w-sm text-balance text-4xl leading-tight font-semibold tracking-tight xl:text-5xl">
                La carta de tu negocio, <span className="text-primary">en un QR.</span>
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                {features.map(feature => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <figure className="max-w-sm overflow-hidden rounded-[18px] bg-[#fffdf9] text-[#17130f] shadow-[0_20px_45px_rgba(0,0,0,0.35)]">
              <Image src="/koda-landing/cafe.webp" alt="Latte servido en Café Hola Koda" width={560} height={280}
                sizes="384px" className="aspect-[2.4/1] w-full object-cover" />
              <figcaption className="flex items-center justify-between gap-4 px-4 py-3">
                <div>
                  <p className="font-semibold">Café Hola Koda</p>
                  <p className="text-sm text-[#736a5d]">Carta digital</p>
                </div>
                <QrCode className="size-7 shrink-0" aria-hidden />
              </figcaption>
            </figure>
          </div>
          <div aria-hidden />
        </div>
      </aside>
      <div className="flex min-w-0 flex-col items-center justify-center gap-6 px-5 py-10 sm:px-8">
        <div className="lg:hidden"><MenuWordmark /></div>
        {children}
      </div>
    </main>
  )
}

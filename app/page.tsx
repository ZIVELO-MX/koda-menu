import Image from "next/image"
import { headers } from "next/headers"
import { DemoQr } from "@/components/koda-menu/demo-qr"
import { demoMenuUrl, panelOrigin } from "@/lib/koda-menu/origins"

type Search = Promise<{ onboarding?: string; business?: string; auth?: string }>

export default async function Home({ searchParams }: { searchParams: Search }) {
  const panel = panelOrigin()
  const host = (await headers()).get("host")?.toLowerCase()
  if (panel && host === new URL(panel).host) {
    const { default: KodaMenuPage } = await import("./koda-menu/page")
    return <KodaMenuPage searchParams={searchParams} />
  }
  const demoUrl = demoMenuUrl()
  return (
    <main className="forced-light grid min-h-screen place-items-center bg-[#fff7ee] px-5 py-14 text-[#251913]">
      <div className="grid w-full max-w-4xl items-center gap-10 sm:grid-cols-2">
        <section>
          <p className="mb-3 font-semibold">Koda Menu</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Tu carta en un QR</h1>
          <p className="mt-4 max-w-sm text-lg">Publica tu PDF con la portada de tu negocio y mantén la carta al día desde el panel.</p>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <a className="rounded-xl bg-[#ff6b35] px-5 py-3 font-semibold text-[#251913]" href={demoUrl}>Ver menú de prueba</a>
            <a className="font-semibold underline" href={panel ?? "/koda-menu"}>Ir al panel</a>
          </div>
        </section>
        <figure className="overflow-hidden rounded-3xl border border-[#ead5c5] bg-white">
          <Image unoptimized loading="eager" className="aspect-[2/1] w-full object-cover" src="/koda-landing/cafe.webp" alt="Latte de Café Hola Koda" width={560} height={280} />
          <figcaption className="flex items-center justify-between gap-3 p-4 sm:p-5">
            <span className="text-xl font-semibold">Café Hola Koda</span>
            <DemoQr url={demoUrl} />
          </figcaption>
        </figure>
      </div>
    </main>
  )
}

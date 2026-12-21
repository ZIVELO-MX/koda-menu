"use client"

import { useEffect, useState } from "react"
import { CirclePause, FileQuestion } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { publicationPauseKey, readPublicHash } from "@/lib/koda-menu/publication"
import { getCoverVisibility, type PublishedMenu } from "@/lib/koda-menu/model"
import { getCardIcon } from "@/lib/koda-menu/card-icons"
import { MenuCoverPattern } from "./menu-cover-pattern"
import { MenuSkeleton } from "./menu-skeleton"
import { MenuView, type MenuPdfPageImage } from "./menu-view"

export function PublicMenu({ example, pdfPages, managed = false }: { example?: PublishedMenu; pdfPages?: MenuPdfPageImage[]; managed?: boolean }) {
  const [state, setState] = useState<{ status: "loading" | "error" | "paused" } | { status: "ready"; menu: PublishedMenu }>(example ? { status: "ready", menu: example } : { status: managed ? "paused" : "loading" })

  useEffect(() => {
    if (managed) return
    let sequence = 0
    let isMounted = true
    function load() {
      const request = ++sequence
      const hash = window.location.hash
      try {
        if (hash && localStorage.getItem(publicationPauseKey(window.location.pathname))) {
          setState({ status: "paused" })
          return
        }
      } catch {
        // The public link still works if browser storage is unavailable.
      }
      const revision = !hash && example ? Promise.resolve(example) : readPublicHash(hash)
      void revision.then(
        menu => { if (isMounted && request === sequence) setState({ status: "ready", menu }) },
        () => { if (isMounted && request === sequence) setState({ status: "error" }) },
      )
    }
    function refresh() {
      setState({ status: "loading" })
      load()
    }
    function syncPause(event: StorageEvent) {
      if (event.key === publicationPauseKey(window.location.pathname)) refresh()
    }
    load()
    window.addEventListener("storage", syncPause)
    window.addEventListener("hashchange", refresh)
    return () => {
      isMounted = false
      window.removeEventListener("hashchange", refresh)
      window.removeEventListener("storage", syncPause)
    }
  }, [example, managed])

  const paused = state.status === "paused"
  const menu = state.status === "ready" ? state.menu : undefined
  const visibility = menu ? getCoverVisibility(menu) : undefined
  const patternMode = menu?.coverMarkMode ?? (visibility?.icon && !visibility.logo ? "icon" : "logo")
  const patternLogo = menu?.coverPattern && patternMode === "logo" ? menu.logoUrl : undefined
  const patternIcon = menu?.coverPattern && patternMode === "icon" ? getCardIcon(menu.coverMark)?.Icon : undefined

  return (
    <main className="forced-light relative isolate min-h-screen bg-background px-0.5 py-1 sm:px-6 sm:py-8">
      <MenuCoverPattern logo={patternLogo} icon={patternIcon} accent={visibility?.color ? menu?.accent : undefined} />
      <div className="mx-auto max-w-4xl">
        {state.status === "ready" ? <MenuView menu={state.menu} publicView pdfPages={state.menu === example ? pdfPages : undefined} /> : state.status === "loading"
          ? <MenuSkeleton />
          : <Empty className="mx-3 mt-[12svh] rounded-2xl border border-solid bg-card sm:mx-auto sm:max-w-md">
            <EmptyHeader role="alert">
              <EmptyMedia variant="icon">
                {paused ? <CirclePause aria-hidden /> : <FileQuestion aria-hidden />}
              </EmptyMedia>
              <EmptyTitle>{paused ? "Carta en pausa" : "Carta no disponible"}</EmptyTitle>
              <EmptyDescription>
                {paused
                  ? managed ? "El establecimiento pausó temporalmente esta carta. Vuelve a intentar en unos minutos."
                    : "La publicación está pausada en este navegador."
                  : "Revisa el enlace o pide al establecimiento el código QR de su carta."}
              </EmptyDescription>
            </EmptyHeader>
            {paused && managed ? <EmptyContent>
              <Button variant="outline" onClick={() => window.location.reload()}>Volver a cargar</Button>
            </EmptyContent> : null}
          </Empty>}
      </div>
    </main>
  )
}

"use client"

import { useRef, useState } from "react"
import { ChevronDown, Code2, Sparkles, Store, UserRound, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { localDemoProfiles, type LocalDemoProfile } from "@/lib/koda-core/local-demo-profiles"

const icons = { negocio: Store, onboarding: Sparkles, sellador: UserRound, alta: Plus }

/** Menú Demos del modo local, con el mismo estilo que el de Koda Fidelity. */
export function LocalDemoMenu({ sharedCore, openInitially }: { sharedCore: boolean; openInitially: boolean }) {
  const form = useRef<HTMLFormElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState(false)

  function select(profile: LocalDemoProfile) {
    if (!form.current || !field.current) return
    field.current.value = profile
    setPending(true)
    form.current.requestSubmit()
  }

  return (
    <div className="koda-admin-light fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex max-w-[calc(100%-2rem)] flex-col items-end gap-2">
      <form ref={form} method="post" action="/api/koda-core/session/demo">
        <input ref={field} type="hidden" name="profile" />
      </form>
      <DropdownMenu defaultOpen={openInitially}>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" disabled={pending}
            className="min-h-11 gap-2 rounded-xl bg-card px-3.5 shadow-md data-[state=open]:bg-accent">
            <Code2 aria-hidden="true" className="text-primary" />
            {pending ? "Iniciando sesión…" : "Demos"}
            <ChevronDown aria-hidden="true" className="size-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} collisionPadding={16}
          className="koda-admin-light w-68 max-w-[calc(100vw-2rem)] rounded-2xl border-border p-1.5 shadow-lg">
          <DropdownMenuLabel className="px-2.5 py-2">Cuentas de prueba</DropdownMenuLabel>
          <DropdownMenuSeparator className="mx-1.5 mt-0 mb-1" />
          {(Object.keys(localDemoProfiles) as LocalDemoProfile[]).filter(id => sharedCore || id === "negocio" || id === "onboarding").map(id => {
            const Icon = icons[id]
            const { label, description } = localDemoProfiles[id]
            return (
              <DropdownMenuItem key={id} className="min-h-14 cursor-pointer gap-3 rounded-xl p-2.5" onSelect={() => select(id)}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10">
                  <Icon aria-hidden="true" className="size-4 text-primary" />
                </span>
                <span className="min-w-0">
                  <span className="block font-medium">{label}</span>
                  <span className="block text-xs text-muted-foreground">{description}</span>
                </span>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

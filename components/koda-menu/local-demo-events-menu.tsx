"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, Code2, FileText, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { localDemoEvents, type LocalDemoEvent } from "@/lib/koda-core/local-demo-events"

const icons = { "change-pdf": FileText, reset: RotateCcw } satisfies Record<LocalDemoEvent, typeof Code2>

/** Menú Eventos del modo local, con el mismo estilo que el de Koda Fidelity. */
export function LocalDemoEventsMenu() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<{ message: string; error: boolean } | null>(null)

  async function simulate(event: LocalDemoEvent) {
    setPending(true)
    setResult(null)
    try {
      const reply = await fetch("/api/koda-menu/demo-events", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ event }),
      })
      const body: { message?: string; error?: string } = await reply.json().catch(() => ({}))
      setResult(reply.ok
        ? { message: body.message ?? "Evento aplicado.", error: false }
        : { message: body.error ?? "No se pudo simular el evento. Inténtalo de nuevo.", error: true })
      if (reply.ok) router.refresh()
    } catch {
      setResult({ message: "No se pudo simular el evento. Inténtalo de nuevo.", error: true })
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="koda-admin-light fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-40 flex max-w-[calc(100%-2rem)] flex-col items-end gap-2">
      <p role="status" aria-live="polite"
        className={result ? `rounded-xl border bg-card px-3 py-2 text-sm shadow-md ${result.error ? "text-destructive" : ""}` : "sr-only"}>
        {result?.message}
      </p>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" disabled={pending}
            className="min-h-11 gap-2 rounded-xl bg-card px-3.5 shadow-md data-[state=open]:bg-accent">
            <Code2 aria-hidden className="text-primary" />
            {pending ? "Aplicando evento…" : "Eventos"}
            <ChevronDown aria-hidden className="size-3.5 text-muted-foreground" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={8} collisionPadding={16}
          className="koda-admin-light w-68 max-w-[calc(100vw-2rem)] rounded-2xl border-border p-1.5 shadow-lg">
          <DropdownMenuLabel className="px-2.5 py-2">Simular evento</DropdownMenuLabel>
          <DropdownMenuSeparator className="mx-1.5 mt-0 mb-1" />
          {localDemoEvents.map(({ id, label, description }) => {
            const Icon = icons[id]
            return (
              <DropdownMenuItem key={id} className="min-h-11 cursor-pointer items-start gap-3 rounded-xl px-2.5 py-2"
                onSelect={() => void simulate(id)}>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon aria-hidden className="size-4" />
                </span>
                <span className="grid gap-0.5">
                  <span className="font-medium">{label}</span>
                  <span className="text-xs text-muted-foreground">{description}</span>
                </span>
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

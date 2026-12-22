"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { BadgeCheck, Loader2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

type Result = "sent" | "verified" | "retry" | "error"

const messages: Partial<Record<Result, string>> = {
  sent: "Te enviamos un enlace. Ábrelo desde tu correo para terminar.",
  retry: "Espera unos minutos antes de pedir otro enlace.",
  error: "No pudimos enviar el enlace. Inténtalo de nuevo.",
}

export type AccountEmailData = {
  /** Ya viene recortado desde el servidor. */
  email: string
  /** undefined si Core todavía no informa el estado: no se muestra ni chip ni botón. */
  verified?: boolean
}

export function AccountEmail({ email, verified }: AccountEmailData) {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<Result>()

  async function verify() {
    setPending(true)
    const status = await fetch("/api/koda-core/session/verification-email", { method: "POST" })
      .then(reply => reply.status, () => 0)
    setPending(false)
    setResult(status === 202 ? "sent" : status === 409 ? "verified" : status === 429 ? "retry" : "error")
    // Ya lo había verificado en otra pestaña: se vuelve a leer el estado.
    if (status === 409) router.refresh()
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-muted/30 p-4">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Correo de la cuenta</p>
          <p className="truncate font-medium">{email}</p>
        </div>
        {verified || result === "verified" ? (
          <Badge className="rounded-full bg-green-100 px-2.5 py-1 text-green-700"><BadgeCheck aria-hidden /> Verificado</Badge>
        ) : verified === false ? (
          <Button variant="outline" className="min-h-11" onClick={verify} disabled={pending || result === "sent"}>
            {pending ? <Loader2 className="motion-safe:animate-spin" aria-hidden /> : null}
            {result === "sent" ? "Enlace enviado" : "Verificar correo"}
          </Button>
        ) : null}
      </div>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">{result ? messages[result] : null}</p>
    </div>
  )
}

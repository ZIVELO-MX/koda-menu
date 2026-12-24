"use client"

import { useEffect, useState, type FormEvent } from "react"
import { ArrowLeft, Mail } from "lucide-react"
import { PasswordRequirements } from "@/components/auth/password-requirements"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { resetErrors } from "@/lib/koda-core/reset-errors"
import { cumpleLasReglas, type ReglaDeContrasena } from "@/lib/reglas-de-contrasena"
import { cn } from "@/lib/utils"

const cardClass = "auth-card-enter w-full max-w-md rounded-[14px] border-border/60 shadow-[0_12px_32px_rgba(28,27,23,0.12),0_2px_4px_rgba(28,27,23,0.04)]"

function BackToLogin() {
  return (
    <CardFooter className="flex-col gap-2 text-sm text-muted-foreground">
      <a href="/login" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Volver a iniciar sesión</a>
    </CardFooter>
  )
}

function ResetEmailSent({ email }: { email?: string }) {
  return (
    <Card className={cardClass}>
      <CardHeader className="text-center" role="status">
        <CardTitle asChild><h1 className="text-2xl">Revisa tu correo</h1></CardTitle>
        <CardDescription>
          Si {email ? <strong className="break-words">{email}</strong> : "tu correo"} tiene una cuenta, le llegó un enlace para crear una contraseña nueva.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-center">
        <div className="mail-bounce mx-auto flex size-20 items-center justify-center rounded-full bg-primary/10">
          <Mail className="size-10 text-primary" aria-hidden />
        </div>
        <p className="text-sm text-muted-foreground">
          El enlace vale 15 minutos y sirve una sola vez. Si no llega en unos minutos, revisa el correo no deseado.
        </p>
      </CardContent>
      <CardFooter className="flex-col gap-2 text-sm text-muted-foreground">
        <a href="/login" className="inline-flex min-h-11 items-center gap-1 text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> Volver al inicio de sesión
        </a>
      </CardFooter>
    </Card>
  )
}

// Pide a Koda Core el correo con el enlace para cambiar la contraseña. Sin JavaScript,
// el formulario se envía igual y la ruta regresa aquí con el resultado.
export function MenuForgotPasswordForm({ sent, error: initialError }: { sent?: boolean; error?: string }) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(initialError)
  const [sentTo, setSentTo] = useState<string>()

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim()
    setPending(true)
    setError(undefined)
    try {
      const reply = await fetch("/api/koda-core/session/password-reset-request", {
        method: "POST", headers: { Accept: "application/json" }, body: new URLSearchParams({ email }),
      })
      if (reply.ok) setSentTo(email)
      else setError(reply.status === 429 ? resetErrors.retry : reply.status === 400 ? resetErrors.invalid : resetErrors.unavailable)
    } catch {
      setError(resetErrors.unavailable)
    } finally {
      setPending(false)
    }
  }

  if (sentTo || sent) return <ResetEmailSent email={sentTo} />

  return (
    <Card className={cardClass}>
      <CardHeader className="text-center">
        <CardTitle asChild><h1 className="text-2xl">Recupera tu contraseña</h1></CardTitle>
        <CardDescription>Te enviaremos un enlace para crear una nueva.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action="/api/koda-core/session/password-reset-request" method="post" className="space-y-4" onSubmit={submit}>
          {error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <div className="space-y-2">
            <Label htmlFor="reset-email">Correo electrónico</Label>
            <Input id="reset-email" name="email" type="email" className="h-11" placeholder="tu@negocio.com"
              autoComplete="username" maxLength={254} required />
          </div>
          <Button className="min-h-11 w-full" type="submit" disabled={pending}>{pending ? "Enviando..." : "Enviar enlace"}</Button>
        </form>
      </CardContent>
      <BackToLogin />
    </Card>
  )
}

// Aplica el token del correo con la contraseña nueva, con las mismas reglas del registro.
export function MenuResetPasswordForm({ token, passwordRules }: { token: string; passwordRules: ReglaDeContrasena[] }) {
  // El token queda solo en el formulario: sale de la dirección y del historial.
  useEffect(() => { window.history.replaceState(null, "", "/reset-password") }, [])
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [pending, setPending] = useState(false)
  const allRequirementsMet = password.length > 0 && cumpleLasReglas(passwordRules, password)
  const passwordsMatch = confirm.length > 0 && password === confirm
  const passwordsDoNotMatch = confirm.length > 0 && password !== confirm

  return (
    <Card className={cardClass}>
      <CardHeader className="text-center">
        <CardTitle asChild><h1 className="text-2xl">Crea una contraseña nueva</h1></CardTitle>
        <CardDescription>Al guardarla, se cierran tus sesiones abiertas.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action="/api/koda-core/session/password-reset" method="post" className="space-y-4" onSubmit={event => {
          if (!allRequirementsMet || !passwordsMatch) event.preventDefault()
          else setPending(true)
        }}>
          <input type="hidden" name="token" value={token} />
          <div className="space-y-2">
            <Label htmlFor="new-password">Contraseña nueva</Label>
            <Input id="new-password" name="password" type="password" placeholder="Crea una contraseña" required autoComplete="new-password" maxLength={1024}
              value={password} onChange={event => setPassword(event.target.value)}
              className={cn("transition-colors", password.length > 0 && allRequirementsMet && "border-primary",
                password.length > 0 && !allRequirementsMet && "border-destructive/50")} />
            <div className={cn("pw-req-container", password.length > 0 && "is-open")}>
              <div className="pw-req-inner pt-1"><PasswordRequirements password={password} rules={passwordRules} /></div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-password">Confirmar contraseña</Label>
            <Input id="confirm-password" name="confirm" type="password" placeholder="Confirma tu contraseña" required autoComplete="new-password" maxLength={1024}
              value={confirm} onChange={event => setConfirm(event.target.value)} aria-invalid={passwordsDoNotMatch || undefined}
              className={cn(passwordsDoNotMatch && "border-destructive", passwordsMatch && "border-primary")} />
            {passwordsDoNotMatch && <p className="text-xs text-destructive">Las dos contraseñas no son iguales.</p>}
          </div>
          <Button type="submit" className="min-h-11 w-full" disabled={pending || !allRequirementsMet || !passwordsMatch}>
            {pending ? "Guardando..." : "Guardar contraseña"}
          </Button>
        </form>
      </CardContent>
      <BackToLogin />
    </Card>
  )
}

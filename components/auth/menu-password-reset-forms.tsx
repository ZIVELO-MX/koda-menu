"use client"

import { useState } from "react"
import { PasswordRequirements } from "@/components/auth/password-requirements"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cumpleLasReglas } from "@/lib/reglas-de-contrasena"
import { cn } from "@/lib/utils"

const cardClass = "auth-card-enter w-full max-w-md rounded-[14px] border-border/60 shadow-[0_12px_32px_rgba(28,27,23,0.12),0_2px_4px_rgba(28,27,23,0.04)]"

function Messages({ notice, error }: { notice?: string; error?: string }) {
  return <>
    {notice && <p role="status" className="rounded-lg border bg-muted p-3 text-sm text-muted-foreground">{notice}</p>}
    {error && <p role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
  </>
}

function BackToLogin() {
  return (
    <CardFooter className="flex-col gap-2 text-sm text-muted-foreground">
      <a href="/login" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Volver a iniciar sesión</a>
    </CardFooter>
  )
}

// Pide a Koda Core el correo con el enlace para cambiar la contraseña.
export function MenuForgotPasswordForm({ notice, error }: { notice?: string; error?: string }) {
  const [pending, setPending] = useState(false)
  return (
    <Card className={cardClass}>
      <CardHeader className="text-center">
        <CardTitle asChild><h1 className="text-2xl">Recupera tu contraseña</h1></CardTitle>
        <CardDescription>Te enviaremos un enlace para crear una nueva.</CardDescription>
      </CardHeader>
      <CardContent>
        <form action="/api/koda-core/session/password-reset-request" method="post" className="space-y-4" onSubmit={() => setPending(true)}>
          <Messages notice={notice} error={error} />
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
export function MenuResetPasswordForm({ token }: { token: string }) {
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [pending, setPending] = useState(false)
  const allRequirementsMet = password.length > 0 && cumpleLasReglas(password)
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
              <div className="pw-req-inner pt-1"><PasswordRequirements password={password} /></div>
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

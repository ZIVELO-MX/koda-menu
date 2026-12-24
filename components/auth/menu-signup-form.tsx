"use client"

import { useState } from "react"
import { PasswordRequirements } from "@/components/auth/password-requirements"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { cumpleLasReglas, type ReglaDeContrasena } from "@/lib/reglas-de-contrasena"
import { cn } from "@/lib/utils"

// Registro de la cuenta Koda con la misma forma que Koda Fidelity: correo,
// contraseña con sus reglas a la vista y confirmación. Menu solo da de alta
// negocios, así que no tiene el paso «¿Cómo usarás…?» de Fidelity.
export function MenuSignupForm({ error, passwordRules }: { error?: string; passwordRules: ReglaDeContrasena[] }) {
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [pending, setPending] = useState(false)
  const allRequirementsMet = password.length > 0 && cumpleLasReglas(passwordRules, password)
  const passwordsMatch = confirm.length > 0 && password === confirm
  const passwordsDoNotMatch = confirm.length > 0 && password !== confirm

  return (
    <Card className="auth-card-enter w-full max-w-md rounded-[14px] border-border/60 shadow-[0_12px_32px_rgba(28,27,23,0.12),0_2px_4px_rgba(28,27,23,0.04)]">
      <CardHeader className="text-center">
        <CardTitle asChild><h1 className="text-2xl">Crear cuenta</h1></CardTitle>
        <CardDescription>Crea tu cuenta para empezar</CardDescription>
      </CardHeader>
      <CardContent>
        <form action="/api/koda-core/session/signup" method="post" className="space-y-4" onSubmit={event => {
          if (!allRequirementsMet || !passwordsMatch) event.preventDefault()
          else setPending(true)
        }}>
          {error && (
            <div role="alert" className="rounded-lg border border-destructive/20 bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">Correo electrónico</Label>
            <Input id="email" name="email" type="email" placeholder="Escribe tu correo" required autoComplete="email" maxLength={254}
              className="transition-colors [&:user-invalid]:border-destructive [&:user-valid]:border-primary" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Contraseña</Label>
            <Input id="password" name="password" type="password" placeholder="Crea una contraseña" required autoComplete="new-password" maxLength={1024}
              value={password} onChange={event => setPassword(event.target.value)}
              className={cn("transition-colors", password.length > 0 && allRequirementsMet && "border-primary",
                password.length > 0 && !allRequirementsMet && "border-destructive/50")} />
            <div className={cn("pw-req-container", password.length > 0 && "is-open")}>
              <div className="pw-req-inner pt-1"><PasswordRequirements password={password} rules={passwordRules} /></div>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirmar contraseña</Label>
            <Input id="confirm" name="confirm" type="password" placeholder="Confirma tu contraseña" required autoComplete="new-password" maxLength={1024}
              value={confirm} onChange={event => setConfirm(event.target.value)} aria-invalid={passwordsDoNotMatch || undefined}
              className={cn(passwordsDoNotMatch && "border-destructive", passwordsMatch && "border-primary")} />
            {passwordsDoNotMatch && <p className="text-xs text-destructive">Las dos contraseñas no son iguales.</p>}
          </div>
          <Button type="submit" className="min-h-11 w-full" disabled={pending || !allRequirementsMet || !passwordsMatch}>
            {pending ? "Creando cuenta..." : "Continuar"}
          </Button>
        </form>
      </CardContent>
      <CardFooter className="flex-col gap-2 text-sm text-muted-foreground">
        <span>
          ¿Ya tienes cuenta?{" "}
          <a href="/login" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Iniciar sesión</a>
        </span>
      </CardFooter>
    </Card>
  )
}

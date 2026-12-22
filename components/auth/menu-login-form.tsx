"use client"

import { useEffect, useRef, useState, type FormEvent } from "react"
import { Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function MenuLoginForm({ error, notice, business, signupEnabled }: { error?: string; notice?: string; business?: string; signupEnabled: boolean }) {
  const [email, setEmail] = useState("")
  const [passwordStep, setPasswordStep] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [alert, setAlert] = useState(error)
  const passwordHeading = useRef<HTMLHeadingElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (passwordStep) passwordHeading.current?.focus({ preventScroll: true })
    else if (emailInput.current?.value) emailInput.current.focus({ preventScroll: true })
  }, [passwordStep])

  function advance(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAlert(undefined)
    setPasswordStep(true)
  }

  return (
    <Card className="auth-card-enter w-full max-w-md rounded-[14px] border-border/60 py-8 shadow-[0_12px_32px_rgba(28,27,23,0.12),0_2px_4px_rgba(28,27,23,0.04)] motion-reduce:transition-none">
      <CardHeader className="text-center">
        <CardTitle asChild><h1 ref={passwordHeading} tabIndex={-1} className="text-2xl focus:outline-none! focus:shadow-none!">{passwordStep ? "Ingresa tu contraseña" : "Inicia sesión"}</h1></CardTitle>
        <CardDescription className="break-words">{passwordStep ? email : "Usa tu cuenta Koda para administrar tu carta."}</CardDescription>
      </CardHeader>
      <CardContent>
        {notice && <p role="status" className="mb-4 rounded-lg border bg-muted p-3 text-sm text-muted-foreground">{notice}</p>}
        {alert && <p role="alert" className="mb-4 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive">{alert}</p>}
        {passwordStep ? (
          <form key="password" action="/api/koda-core/session/login" method="post" className="auth-step-enter space-y-4">
            <input className="sr-only" type="email" name="email" value={email} autoComplete="username" tabIndex={-1} aria-hidden="true" readOnly />
            {business && <input type="hidden" name="business" value={business} />}
            <div className="space-y-2">
              <Label htmlFor="menu-password">Contraseña</Label>
              <div className="relative">
                <Input id="menu-password" className="h-11 pr-12" name="password" type={showPassword ? "text" : "password"}
                  autoComplete="current-password" placeholder="Escribe tu contraseña" maxLength={1024} required />
                <Button type="button" variant="ghost" className="absolute top-0 right-0 size-11"
                  aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"} onClick={() => setShowPassword(value => !value)}>
                  {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                </Button>
              </div>
            </div>
            <Button className="min-h-11 w-full" type="submit">Iniciar sesión</Button>
            <a href="/forgot-password" className="flex min-h-11 items-center justify-center text-sm font-medium text-primary hover:underline">¿Olvidaste tu contraseña?</a>
            <Button type="button" variant="ghost" className="min-h-11 w-full text-muted-foreground"
              onClick={() => { setPasswordStep(false); setShowPassword(false) }}>Usar otro correo</Button>
          </form>
        ) : (
          <form key="email" onSubmit={advance} className="auth-step-enter space-y-4">
            <div className="space-y-2">
              <Label htmlFor="menu-email">Correo electrónico</Label>
              <Input ref={emailInput} id="menu-email" className="h-11" type="email" value={email}
                onChange={event => setEmail(event.currentTarget.value)} placeholder="tu@negocio.com"
                autoComplete="username" maxLength={254} required />
            </div>
            <Button className="min-h-11 w-full" type="submit">Continuar</Button>
          </form>
        )}
      </CardContent>
      {!passwordStep && signupEnabled && <CardFooter className="flex-col gap-2 text-sm text-muted-foreground">
        <span>
          ¿Tu negocio aún no usa Koda Menu?{" "}
          <a href="/signup" className="inline-flex min-h-11 items-center font-medium text-primary hover:underline">Crea una cuenta</a>
        </span>
      </CardFooter>}
    </Card>
  )
}

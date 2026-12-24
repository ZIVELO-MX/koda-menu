"use client"

import { CheckCircle2, Circle } from "lucide-react"
import { cn } from "@/lib/utils"
import { cumpleLaRegla, type ReglaDeContrasena } from "@/lib/reglas-de-contrasena"

// Las reglas a la vista mientras se escribe, como en el registro de Koda Fidelity.
export function PasswordRequirements({ password, rules }: { password: string; rules: ReglaDeContrasena[] }) {
  return (
    <div className="space-y-1.5 pt-1">
      {rules.map((rule, i) => {
        const ok = cumpleLaRegla(rule, password)
        return (
          <div key={rule.label} className="pw-req flex items-center gap-2" style={{ transitionDelay: `${i * 40}ms` }}>
            {ok ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-primary transition-colors duration-200" />
            ) : (
              <Circle className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-colors duration-200" />
            )}
            <span className={cn("text-xs transition-colors duration-200", ok ? "text-foreground" : "text-muted-foreground")}>
              {rule.label}
            </span>
          </div>
        )
      })}
    </div>
  )
}

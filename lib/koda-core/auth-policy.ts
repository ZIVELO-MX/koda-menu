import { z } from "zod"
import { coreOrigin } from "@/lib/koda-menu/origins"
import type { ReglaDeContrasena } from "@/lib/reglas-de-contrasena"

const schema = z.object({ passwordRules: z.array(z.object({ label: z.string(), pattern: z.string() })) })

/**
 * Las reglas de contraseña que decide Core. Sin respuesta, la pantalla omite la
 * lista de requisitos y Core sigue rechazando una contraseña inválida.
 */
export async function readPasswordRules(): Promise<ReglaDeContrasena[]> {
  try {
    const core = coreOrigin()
    if (!core) throw new Error("Koda Core no está configurado")
    const response = await fetch(new URL("/v1/auth-policy", core), {
      next: { revalidate: 300 }, redirect: "error", signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) throw new Error(`Koda Core respondió ${response.status}`)
    return schema.parse(await response.json()).passwordRules
  } catch (error) {
    console.error("[acceso] no se pudieron leer las reglas de Core", { errorName: error instanceof Error ? error.name : undefined })
    return []
  }
}

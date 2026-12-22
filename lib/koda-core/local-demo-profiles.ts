// Perfiles de prueba del modo local (`pnpm local:dev --core`). Son cuentas demo
// de Koda Core; el simulador (`local/koda-core-mock/server.mjs`) las replica.
// Sellador también existe en Core, pero es un rol de Fidelity: Menu no lo usa.
export const localDemoProfiles = {
  negocio: {
    label: "Negocio", email: "negocio.demo@example.com", businessId: "demo-negocio",
    description: "Entra al panel con Menu activo y su carta publicada",
  },
  alta: {
    label: "Alta nueva", email: "alta.demo@example.com", businessId: null,
    description: "Registra un negocio desde cero",
  },
  onboarding: {
    label: "Onboarding", email: "onboarding.demo@example.com", businessId: "demo-onboarding",
    description: "Negocio con Fidelity activo: activa Menu desde el onboarding",
  },
} as const

export type LocalDemoProfile = keyof typeof localDemoProfiles

export function isLocalDemoProfile(value: unknown): value is LocalDemoProfile {
  return typeof value === "string" && Object.hasOwn(localDemoProfiles, value)
}

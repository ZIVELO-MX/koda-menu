// Perfiles de prueba del modo local (`pnpm local:dev --core-mock`). Deben
// coincidir con las cuentas de `local/koda-core-mock/server.mjs`.
export const localDemoProfiles = {
  negocio: {
    label: "Negocio", email: "negocio.demo@example.com", businessId: "demo-negocio",
    description: "Entra al panel con Menu activo y su carta publicada",
  },
  onboarding: {
    label: "Onboarding", email: "onboarding.demo@example.com", businessId: null,
    description: "Cuenta Koda sin negocio: registra Tu negocio y activa Menu",
  },
} as const

export type LocalDemoProfile = keyof typeof localDemoProfiles

export function isLocalDemoProfile(value: unknown): value is LocalDemoProfile {
  return typeof value === "string" && Object.hasOwn(localDemoProfiles, value)
}

/** Eventos que el modo local puede simular sobre la carta del perfil Negocio, como en Koda Fidelity. */
export const localDemoEvents = [
  { id: "change-pdf", label: "Cambiar la carta", description: "Publica otra versión del PDF con la misma liga y QR" },
  { id: "reset", label: "Restablecer la carta", description: "Vuelve a la carta original de Café Hola Koda" },
] as const

export type LocalDemoEvent = (typeof localDemoEvents)[number]["id"]

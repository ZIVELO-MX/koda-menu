// Las reglas de la contraseña de una cuenta Koda, iguales a las de Koda Fidelity.
export const REGLAS_DE_CONTRASENA: { etiqueta: string; cumple: (clave: string) => boolean }[] = [
  { etiqueta: "Mínimo 8 caracteres", cumple: (c) => c.length >= 8 },
  { etiqueta: "Una letra mayúscula (A–Z)", cumple: (c) => /[A-Z]/.test(c) },
  { etiqueta: "Un carácter especial (!@#$%...)", cumple: (c) => /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(c) },
]

export function cumpleLasReglas(clave: string): boolean {
  return REGLAS_DE_CONTRASENA.every((regla) => regla.cumple(clave))
}

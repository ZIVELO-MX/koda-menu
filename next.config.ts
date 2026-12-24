import type { NextConfig } from "next"
import { publicOrigin } from "./lib/koda-menu/origins"

const origin = process.env.NODE_ENV === "development" ? publicOrigin() : null

// Las mismas que usa Fidelity: nadie puede incrustar el panel o la carta en otro
// sitio, ni inyectar <base>, <object> o un formulario que envíe a otro dominio.
export const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000" },
]

const config: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: origin ? [new URL(origin).hostname] : undefined,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Su dirección trae un dato de un solo uso: las demás peticiones de la
      // página envían solo el origen. Con no-referrer, el navegador mandaría
      // Origin: null y el formulario se rechazaría.
      { source: "/reset-password", headers: [{ key: "Referrer-Policy", value: "strict-origin" }] },
    ]
  },
  // En local la carta viaja en el cuerpo de la solicitud y `proxy.ts` lo recorta a 10 MB
  // por omisión. En producción los archivos suben directo a S3.
  experimental: process.env.NODE_ENV === "development" ? { proxyClientMaxBodySize: "22mb" } : undefined,
}

export default config

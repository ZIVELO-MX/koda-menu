import type { NextConfig } from "next"
import { publicOrigin } from "./lib/koda-menu/origins"

const origin = process.env.NODE_ENV === "development" ? publicOrigin() : null

const config: NextConfig = {
  allowedDevOrigins: origin ? [new URL(origin).hostname] : undefined,
  // En local la carta viaja en el cuerpo de la solicitud y `proxy.ts` lo recorta a 10 MB
  // por omisión. En producción los archivos suben directo a S3.
  experimental: process.env.NODE_ENV === "development" ? { proxyClientMaxBodySize: "22mb" } : undefined,
}

export default config

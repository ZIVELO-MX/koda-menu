import type { NextConfig } from "next"
import { publicOrigin } from "./lib/koda-menu/origins"

const origin = process.env.NODE_ENV === "development" ? publicOrigin() : null

const config: NextConfig = {
  allowedDevOrigins: origin ? [new URL(origin).hostname] : undefined,
}

export default config

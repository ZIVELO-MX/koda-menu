import { NextResponse, type NextRequest } from "next/server"
import { panelOrigin, publicOrigin } from "@/lib/koda-menu/origins"

export function proxy(request: NextRequest) {
  const panel = panelOrigin()
  const publicSite = publicOrigin()
  const host = request.headers.get("host")?.toLowerCase()
  if (publicSite && panel !== publicSite && host === new URL(publicSite).host) {
    return new NextResponse(null, { status: 404 })
  }
  return NextResponse.next()
}

export const config = {
  matcher: ["/", "/onboarding", "/login", "/signup", "/forgot-password", "/reset-password", "/api/koda-core/:path*", "/api/koda-menu/publications/:path*"],
}

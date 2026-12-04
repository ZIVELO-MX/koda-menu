import type { Metadata } from "next"
import localFont from "next/font/local"
import type { ReactNode } from "react"
import "./globals.css"

const switzer = localFont({
  src: [
    { path: "../public/fonts/switzer-400.woff2", weight: "400" },
    { path: "../public/fonts/switzer-500.woff2", weight: "500" },
    { path: "../public/fonts/switzer-600.woff2", weight: "600" },
    { path: "../public/fonts/switzer-700.woff2", weight: "700" },
  ],
  variable: "--font-switzer",
  display: "swap",
})

const mono = localFont({
  src: "../public/fonts/jetbrains-mono-latin.woff2",
  variable: "--font-jetbrains",
  display: "swap",
  preload: false,
})

export const metadata: Metadata = {
  title: "Koda Menu",
  icons: { icon: "/koda-menu/logo.svg" },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-MX">
      <body className={`${switzer.variable} ${mono.variable} font-sans antialiased`}>{children}</body>
    </html>
  )
}

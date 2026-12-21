"use client"

import { QRCodeSVG } from "qrcode.react"

export function DemoQr({ url }: { url: string }) {
  return <QRCodeSVG value={url} size={144} marginSize={4} title="QR de la carta de Café Hola Koda" />
}

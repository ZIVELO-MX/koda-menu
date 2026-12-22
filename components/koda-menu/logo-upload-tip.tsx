"use client"

import { createContext, useContext, useRef, useState, type ReactNode } from "react"
import { AnnouncementDialog } from "./announcement-dialog"

type LogoSize = { width: number; height: number }
const LogoUploadContext = createContext<(size: LogoSize) => void>(() => {})

const logoTip = {
  id: "logo-fuera-del-cuadrado",
  enabled: true,
  title: "¡Alto ahí! Aquí los logos juegan en cuadrado",
  description: "Puedes usar tu logo tal cual. Para que se distinga mejor en tu carta y en el centro del QR, prueba con una versión cuadrada o con el símbolo de tu marca.",
  photo: "/koda-menu/consejo-logo-qr.gif",
  link: "",
}

export function useLogoUploadTip() {
  return useContext(LogoUploadContext)
}

export function LogoUploadTipProvider({ children, businessId, hasPriorUpload, syncWithCore = false, onUpload }: {
  children: ReactNode
  businessId?: string
  hasPriorUpload?: boolean
  syncWithCore?: boolean
  onUpload?: () => void
}) {
  const [open, setOpen] = useState(false)
  const uploadedHere = useRef(false)
  const uploadSequence = useRef(0)

  async function onLogoUploaded({ width, height }: LogoSize) {
    const upload = ++uploadSequence.current
    const storageKey = businessId ? `koda-menu:has-uploaded-logo:${businessId}` : undefined
    let knownUpload = uploadedHere.current || Boolean(hasPriorUpload)
    uploadedHere.current = true
    onUpload?.()
    if (storageKey) {
      try {
        knownUpload ||= localStorage.getItem(storageKey) === "true"
        localStorage.setItem(storageKey, "true")
      } catch {
        // The live editor still remembers uploads if browser storage is unavailable.
      }
    }

    const rectangular = width !== height
    if (rectangular) setOpen(true)
    if (!businessId || !syncWithCore) {
      if (!knownUpload) setOpen(true)
      return
    }
    try {
      const reply = await fetch("/api/koda-core/session/logo-upload", {
        method: "POST",
        body: new URLSearchParams({ business: businessId }),
      })
      if (!reply.ok) throw new Error("Logo upload state unavailable")
      const { firstUpload } = await reply.json()
      if (upload === uploadSequence.current && !rectangular && !knownUpload && firstUpload === true) setOpen(true)
    } catch {
      if (upload === uploadSequence.current && !rectangular && !knownUpload) setOpen(true)
    }
  }

  return (
    <LogoUploadContext.Provider value={onLogoUploaded}>
      {children}
      <AnnouncementDialog announcement={logoTip} open={open} onOpenChange={setOpen} dismissLabel="Entendido" wideGif />
    </LogoUploadContext.Provider>
  )
}

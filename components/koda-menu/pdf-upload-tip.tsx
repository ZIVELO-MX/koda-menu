"use client"

import { createContext, useContext, useRef, useState, type ReactNode } from "react"
import { AnnouncementDialog } from "./announcement-dialog"

const PdfUploadContext = createContext<{ onUploaded: (smallText: boolean) => void; showSmallTextTip: () => void }>({
  onUploaded: () => {},
  showSmallTextTip: () => {},
})

const tip = {
  id: "carta-en-celular",
  enabled: true,
  photo: "/koda-menu/consejo-carta-celular.gif",
  link: "",
}

const smallTextTip = {
  ...tip,
  title: "¡Alto ahí! Esta letra se verá pequeña en un celular",
  description: "Puedes usar tu carta tal cual. Para que tus clientes la lean sin acercarla, prueba con una versión vertical, de una sola columna y con letra más grande.",
}

const firstUploadTip = {
  ...tip,
  title: "Tus clientes leerán esta carta en su celular",
  description: "Puedes usar tu carta tal cual. Las versiones verticales, de una sola columna y con letra grande son las que mejor se leen sin acercarlas.",
}

export function usePdfUploadTip() {
  return useContext(PdfUploadContext)
}

/** Muestra el consejo en la primera carga del negocio y cada vez que la letra sea pequeña para un celular. */
export function PdfUploadTipProvider({ children, businessId, hasPriorUpload = false }: {
  children: ReactNode
  businessId: string
  hasPriorUpload?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [smallText, setSmallText] = useState(false)
  const uploaded = useRef(hasPriorUpload)

  function show(small: boolean) {
    setSmallText(small)
    setOpen(true)
  }

  function onUploaded(small: boolean) {
    const key = `koda-menu:has-uploaded-pdf:${businessId}`
    let known = uploaded.current
    uploaded.current = true
    try {
      known ||= localStorage.getItem(key) === "true"
      localStorage.setItem(key, "true")
    } catch {
      // Sin almacenamiento, la sesión abierta recuerda la carga.
    }
    if (!known || small) show(small)
  }

  return (
    <PdfUploadContext.Provider value={{ onUploaded, showSmallTextTip: () => show(true) }}>
      {children}
      <AnnouncementDialog announcement={smallText ? smallTextTip : firstUploadTip} open={open} onOpenChange={setOpen} dismissLabel="Entendido" wideGif />
    </PdfUploadContext.Provider>
  )
}

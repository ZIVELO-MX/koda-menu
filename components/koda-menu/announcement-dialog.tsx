"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { isAnnouncementInDateRange, mxn, type MenuAnnouncement } from "@/lib/koda-menu/model"

export function AnnouncementDialog({ announcement, open, onOpenChange, dismissLabel = "Ver carta", wideGif = false }: {
  announcement: MenuAnnouncement
  open: boolean
  onOpenChange: (open: boolean) => void
  dismissLabel?: string
  wideGif?: boolean
}) {
  const content = useRef<HTMLDivElement>(null)
  const [failedPhoto, setFailedPhoto] = useState<string>()
  const photo = announcement.photo !== failedPhoto ? announcement.photo : null
  const hasText = Boolean(announcement.title.trim() || announcement.description.trim())
  const close = (
    <DialogClose asChild>
      <Button variant="ghost" size="icon" aria-label="Cerrar"
        className={`absolute top-1 right-1 z-10 size-11 rounded-full focus-visible:ring-0 focus-visible:outline-current! ${photo && !wideGif ? "bg-black/55 text-white hover:bg-black/70 hover:text-white" : "bg-transparent text-foreground hover:bg-transparent hover:text-foreground"}`}>
        <X className="size-5" aria-hidden />
      </Button>
    </DialogClose>
  )
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent ref={content} showCloseButton={false}
        onOpenAutoFocus={event => {
          event.preventDefault()
          content.current?.focus({ preventScroll: true })
        }}
        className="menu-announcement-dialog max-h-[90dvh] overflow-y-auto focus:outline-none! motion-reduce:animate-none">
        {photo ? (
          <div className={wideGif ? "relative motion-reduce:hidden" : "relative"}>
            <Image src={photo} alt="" width={wideGif ? 1000 : 800} height={wideGif ? 400 : 450} unoptimized
              onError={() => {
                setFailedPhoto(photo)
                // Un anuncio de solo imagen no tiene nada más que mostrar.
                if (!hasText) onOpenChange(false)
              }}
              className={wideGif ? "aspect-[5/2] w-full rounded-lg object-contain" : "aspect-video w-full rounded-lg bg-muted object-cover"} />
            {wideGif ? null : close}
          </div>
        ) : null}
        {!photo || wideGif ? close : null}
        <DialogHeader className={!hasText ? "sr-only" : photo && !wideGif ? undefined : "pr-10"}>
          <DialogTitle className={!announcement.title.trim() ? "sr-only" : undefined}>{announcement.title.trim() || "Anuncio"}</DialogTitle>
          <DialogDescription className={!announcement.description.trim() ? "sr-only" : undefined}>
            {announcement.description.trim() || "Anuncio del establecimiento"}
          </DialogDescription>
        </DialogHeader>
        {announcement.price !== undefined ? <p className="flex items-baseline justify-center gap-2 text-lg sm:justify-start font-semibold">
          {mxn.format(announcement.price)}
          {announcement.originalPrice !== undefined ? <s className="text-sm font-normal text-muted-foreground">{mxn.format(announcement.originalPrice)}</s> : null}
        </p> : null}
        <DialogFooter className="items-center gap-3 pt-1 sm:flex-col sm:justify-center">
          {/^https:\/\//i.test(announcement.link) ? (
            <Button variant="outline" asChild><a href={announcement.link} target="_blank" rel="noreferrer">Más información</a></Button>
          ) : null}
          <DialogClose asChild><Button>{dismissLabel}</Button></DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function PublicAnnouncement({ announcement }: { announcement: MenuAnnouncement }) {
  const [open, setOpen] = useState(false)
  const { id, startsOn, endsOn } = announcement
  const key = `koda-menu:announcement:${id}`

  useEffect(() => {
    if (!isAnnouncementInDateRange({ startsOn, endsOn })) return

    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, "seen")
    } catch {
      // Storage can be blocked by the visitor's browser.
    }
    setOpen(true)
  }, [key, startsOn, endsOn])

  return <AnnouncementDialog announcement={announcement} open={open} onOpenChange={setOpen} />
}

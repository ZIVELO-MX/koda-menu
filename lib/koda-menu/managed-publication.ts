import type { PublishedMenu } from "./model"

export type PdfPublication = Exclude<PublishedMenu, { format: "digital" }>

export type ManagedPublication = {
  slug: string
  publicSlug?: string
  version: string
  paused: boolean
  menu: PdfPublication
}

export const managedSlugPattern = /^m-[a-f0-9]{32}$/
export const managedFilePattern = /^[a-f0-9]{64}\.(?:pdf|jpg|png|webp)$/
export const managedAssetPattern = /^\/api\/koda-menu\/assets\/m-[a-f0-9]{32}\/[a-f0-9]{64}\.(?:pdf|jpg|png|webp)$/

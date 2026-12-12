import { menuSlug, publishedMenuSchema, type PublishedMenu } from "./model"

const MAX_LINK = 120_000
const MAX_MENU_BYTES = 256_000

function toBase64(bytes: Uint8Array) {
  let binary = ""
  for (let offset = 0; offset < bytes.length; offset += 8192) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 8192))
  }
  return btoa(binary)
}

export function fromBase64(data: string) {
  return Uint8Array.from(atob(data), char => char.charCodeAt(0))
}

export async function createPublicPath(menu: PublishedMenu) {
  const blob = new Blob([JSON.stringify(menu)])
  if (blob.size > MAX_MENU_BYTES) return null
  const compressed = await new Response(blob.stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()
  const payload = toBase64(new Uint8Array(compressed)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  return payload.length <= MAX_LINK ? `/menu/${menuSlug(menu.name)}#v1.${payload}` : null
}

export async function readPublicHash(hash: string) {
  if (!/^#v1\.[\w-]+$/.test(hash) || hash.length > MAX_LINK + 4) throw new Error("El enlace del menú está incompleto.")
  const bytes = fromBase64(hash.slice(4).replace(/-/g, "+").replace(/_/g, "/"))
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader()
  const decoder = new TextDecoder()
  let size = 0
  let json = ""
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength
      if (size > MAX_MENU_BYTES) throw new Error("Este enlace supera el tamaño admitido.")
      json += decoder.decode(chunk.value, { stream: true })
    }
    return publishedMenuSchema.parse(JSON.parse(json + decoder.decode()))
  } finally {
    await reader.cancel()
  }
}

export function publicationPauseKey(path: string) {
  return `koda-menu:paused:${path}`
}

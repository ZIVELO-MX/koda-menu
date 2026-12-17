import { publicationStore, readAsset } from "@/lib/koda-menu/publication-store"

export async function GET(request: Request, { params }: { params: Promise<{ slug: string; file: string }> }) {
  const store = publicationStore()
  const { slug, file } = await params
  const asset = store && readAsset(store, slug, file)
  if (!asset) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } })
  if ("url" in asset && asset.url) {
    return new Response(null, { status: 307, headers: { Location: asset.url.href, "Cache-Control": "no-store" } })
  }
  if (!asset.bytes) return new Response(null, { status: 404 })
  const headers = new Headers({
    "Content-Type": asset.type, "Cache-Control": "public, max-age=31536000, immutable", "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
  })
  const length = asset.bytes.length
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("range") ?? "")
  if (!range || (!range[1] && !range[2])) {
    headers.set("Content-Length", String(length))
    return new Response(Uint8Array.from(asset.bytes), { headers })
  }
  const start = range[1] ? Number(range[1]) : Math.max(0, length - Number(range[2]))
  const end = Math.min(length - 1, range[1] && range[2] ? Number(range[2]) : length - 1)
  if (start >= length || end < start) {
    headers.set("Content-Range", `bytes */${length}`)
    return new Response(null, { status: 416, headers })
  }
  headers.set("Content-Range", `bytes ${start}-${end}/${length}`)
  headers.set("Content-Length", String(end - start + 1))
  return new Response(Uint8Array.from(asset.bytes.subarray(start, end + 1)), { status: 206, headers })
}

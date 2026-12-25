import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { Utensils, type LucideIcon } from "lucide-react"
import { ImageResponse } from "next/og"
import sharp from "sharp"
import { getCardIcon } from "./card-icons"
import { coverPatternTile, coverPatternTileSize } from "./cover-pattern-tile"
import { getCoverVisibility, type PublishedMenu } from "./model"
import { publicationStore, readAsset } from "./publication-store"
import { shareImageSize } from "./share-image-size"

type Mark = { src: string; width: number; height: number }

const ink = "#1C1B17"
const kodaOrange = "#ff6b35"
const patternScale = 1.4
const patternOffset = -30
const maxLogo = { width: 420, height: 190 }
const maxLogoPixels = 40_000_000

let font: Promise<Buffer> | undefined
function loadFont() {
  return font ??= readFile(join(process.cwd(), "assets", "fonts", "switzer-700.ttf"))
}

function dataUrl(type: string, data: Buffer | string) {
  return `data:${type};base64,${Buffer.from(data).toString("base64")}`
}

function isLight(hex: string) {
  const [red, green, blue] = [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16))
  return (red * 299 + green * 587 + blue * 114) / 1000 > 160
}

// `next/og` no dibuja componentes de cliente como los de Lucide, así que se toman sus trazos.
function iconMark(Icon: LucideIcon, color: string, strokeWidth = 2): Mark {
  const { render } = Icon as unknown as {
    render: (props: object, ref: null) => { props: { iconNode: [tag: string, attributes: Record<string, string>][] } }
  }
  const shapes = render({}, null).props.iconNode.map(([tag, attributes]) =>
    `<${tag} ${Object.entries(attributes).filter(([name]) => name !== "key").map(([name, value]) => `${name}="${value}"`).join(" ")}/>`)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${shapes.join("")}</svg>`
  return { src: dataUrl("image/svg+xml", svg), width: 1, height: 1 }
}

async function readImage(url: string) {
  if (url.startsWith("data:")) return Buffer.from(url.slice(url.indexOf(",") + 1), "base64")
  if (url.startsWith("/koda-menu/")) return readFile(join(process.cwd(), "public", "koda-menu", url.slice("/koda-menu/".length)))
  const [slug, file] = url.split("/").slice(-2)
  const store = publicationStore()
  const asset = store && readAsset(store, slug, file)
  if (!asset) throw new Error("El logo no está disponible.")
  if (asset.bytes) return asset.bytes
  const response = await fetch(asset.url, { signal: AbortSignal.timeout(4000) })
  if (!response.ok) throw new Error(`El logo respondió ${response.status}.`)
  return Buffer.from(await response.arrayBuffer())
}

/** El logo tal cual, con sus proporciones. Se convierte a PNG porque `next/og` no lee WebP. */
async function logoMark(url: string): Promise<Mark | undefined> {
  try {
    const { data, info } = await sharp(await readImage(url), { limitInputPixels: maxLogoPixels })
      .rotate().resize({ width: maxLogo.width * 2, height: maxLogo.height * 2, fit: "inside", withoutEnlargement: true })
      .png().toBuffer({ resolveWithObject: true })
    return { src: dataUrl("image/png", data), width: info.width, height: info.height }
  } catch (error) {
    console.error("No se pudo preparar el logo para compartir la carta.", error)
  }
}

function fit({ width, height }: Mark, box: { width: number; height: number }) {
  const scale = Math.min(box.width / width, box.height / height)
  return { width: width * scale, height: height * scale }
}

function Pattern({ mark }: { mark: Mark }) {
  const step = coverPatternTileSize * patternScale
  const columns = Math.ceil((shareImageSize.width - patternOffset) / step)
  const rows = Math.ceil(shareImageSize.height / step)
  return Array.from({ length: columns * rows }, (_, index) => coverPatternTile.map(({ x, y, size, rotation }) => {
    const { width, height } = fit(mark, { width: size * patternScale, height: size * patternScale })
    const left = (index % columns) * step + x * patternScale - width / 2 + patternOffset
    const top = Math.floor(index / columns) * step + y * patternScale - height / 2
    return <img key={`${index}-${x}`} src={mark.src} alt="" width={width} height={height}
      style={{ position: "absolute", left, top, transform: `rotate(${rotation}deg)`, opacity: 0.14 }} />
  }))
}

async function shareContent(menu: PublishedMenu | undefined) {
  if (!menu) {
    const src = dataUrl("image/svg+xml", await readFile(join(process.cwd(), "public", "koda-menu", "logo.svg")))
    const logo = { src, width: 1, height: 1 }
    return { name: "Koda Menu", accent: kodaOrange, logo, Icon: Utensils, pattern: logo, action: undefined, complete: true }
  }
  const visibility = getCoverVisibility(menu)
  const accent = visibility.color ? menu.accent : ink
  const patternMode = menu.coverMarkMode ?? (visibility.icon && !visibility.logo ? "icon" : "logo")
  const logoPattern = Boolean(menu.coverPattern) && patternMode === "logo"
  const showLogo = visibility.logo || (logoPattern && !visibility.icon)
  const prepared = menu.logoUrl && (showLogo || logoPattern) ? await logoMark(menu.logoUrl) : undefined
  const chosenIcon = getCardIcon(menu.coverMark)?.Icon
  const patternIcon = patternMode === "icon" ? chosenIcon : menu.logoUrl ? Utensils : undefined
  return {
    name: menu.name,
    accent,
    logo: showLogo ? prepared : undefined,
    Icon: (visibility.icon ? chosenIcon : undefined) ?? Utensils,
    pattern: !menu.coverPattern ? undefined : logoPattern && prepared ? prepared : patternIcon && iconMark(patternIcon, accent, 2.4),
    action: "Ver la carta",
    complete: Boolean(prepared) || !menu.logoUrl || !(showLogo || logoPattern),
  }
}

/** Imagen para compartir la carta. Sin carta (en pausa, inexistente o autocontenida) es la genérica de Koda Menu. */
export async function renderShareImage(menu?: PublishedMenu) {
  const [{ name, accent, logo, Icon, pattern, action, complete }, fontData] = await Promise.all([shareContent(menu), loadFont()])
  const onAccent = isLight(accent) ? ink : "#FFFFFF"
  const icon = iconMark(Icon, onAccent)
  const image = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", background: "#FAFAF7", color: ink, fontFamily: "Switzer" }}>
      {pattern ? Pattern({ mark: pattern }) : null}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 760, height: 510, padding: "0 56px", background: "#FFFFFF", border: "2px solid #EBE9E0", borderRadius: 40, textAlign: "center" }}>
        {logo
          ? <img src={logo.src} alt="" {...fit(logo, maxLogo)} />
          : <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 148, height: 148, borderRadius: 32, background: accent }}>
            <img src={icon.src} alt="" width={76} height={76} />
          </div>}
        <div style={{ display: "block", maxWidth: "100%", marginTop: 28, fontSize: name.length > 36 ? 52 : name.length > 20 ? 66 : 84, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.08, lineClamp: 2, wordBreak: "break-word" }}>{name}</div>
        {action ? <div style={{ display: "flex", marginTop: 30, padding: "14px 34px", borderRadius: 999, background: accent, color: onAccent, fontSize: 30, fontWeight: 700 }}>{action}</div> : null}
      </div>
    </div>,
    { ...shareImageSize, fonts: [{ name: "Switzer", data: fontData, weight: 700, style: "normal" }] },
  )
  return { image, complete }
}

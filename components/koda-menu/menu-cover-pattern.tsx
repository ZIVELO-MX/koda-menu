import { useId } from "react"
import type { LucideIcon } from "lucide-react"

// Positions and rotation of the repeating icon tile used in Koda Fidelity.
const tile = [
  { x: 34, y: 30, size: 30, rotation: -14 },
  { x: 104, y: 52, size: 22, rotation: 20 },
  { x: 60, y: 96, size: 26, rotation: 10 },
  { x: 118, y: 112, size: 18, rotation: -26 },
  { x: 22, y: 120, size: 16, rotation: 34 },
  { x: 126, y: 22, size: 16, rotation: 6 },
]

export function MenuCoverPattern({ logo, icon: Icon, accent, thumbnail = false }: {
  logo?: string | null
  icon?: LucideIcon
  accent?: string
  thumbnail?: boolean
}) {
  const id = useId()
  if (!logo && !Icon) return null
  const tileSize = thumbnail ? 80 : 150

  return (
    <svg aria-hidden="true" focusable="false" data-menu-cover-pattern
      className="pointer-events-none absolute inset-0 -z-10 size-full text-muted-foreground" style={{ color: accent, opacity: thumbnail ? 0.8 : 0.12 }}>
      <defs>
        <pattern id={id} width={tileSize} height={tileSize} viewBox="0 0 150 150" patternUnits="userSpaceOnUse">
          {tile.map(({ x, y, size, rotation }) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${rotation}) translate(${-size / 2} ${-size / 2})`}>
              {logo ? <image href={logo} width={size} height={size} />
                : Icon ? <Icon size={size} strokeWidth={40.8 / size} /> : null}
            </g>
          ))}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

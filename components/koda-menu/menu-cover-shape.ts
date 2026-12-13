import type { MenuDraft } from "@/lib/koda-menu/model"

export type CoverIconShape = NonNullable<MenuDraft["coverIconShape"]>

export type MarkShape = Exclude<CoverIconShape, "rectangle">

export type CoverLogoShape = NonNullable<MenuDraft["coverMarkShape"]>

export const coverLogoCorners: Record<CoverLogoShape, string> = {
  square: "rounded-none",
  rounded: "rounded-lg",
  circle: "rounded-full",
  rectangle: "rounded-lg",
}

export function resolveCoverIconShape(iconShape?: CoverIconShape): MarkShape {
  return iconShape === "square" || iconShape === "circle" ? iconShape : "rounded"
}

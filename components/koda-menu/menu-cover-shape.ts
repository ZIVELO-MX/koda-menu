import type { MenuDraft } from "@/lib/koda-menu/model"

export type CoverLogoShape = NonNullable<MenuDraft["coverMarkShape"]>

export const coverLogoCorners: Record<CoverLogoShape, string> = {
  square: "rounded-none",
  rounded: "rounded-lg",
  circle: "rounded-full",
  rectangle: "rounded-lg",
}

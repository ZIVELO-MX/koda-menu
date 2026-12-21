"use client"

import type { ReactNode } from "react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { DropdownMenu, DropdownMenuContent, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"

// Parte el correo antes de la @ en vez de a media palabra; solo si una parte
// no cabe sola se corta dentro de ella.
function Email({ value }: { value: string }) {
  const at = value.indexOf("@")
  return at > 0 ? <>{value.slice(0, at)}<wbr />{value.slice(at)}</> : value
}

export function SidebarProfile({ name, businessName, email, color, photo, collapsed, detail, className, children }: {
  name: string
  businessName: string
  email: string
  color: string
  photo?: string | null
  collapsed?: boolean
  detail?: ReactNode
  className?: string
  children: ReactNode
}) {
  const avatar = (size: string) => (
    <Avatar className={cn("shrink-0", size)}>
      {photo ? <AvatarImage src={photo} alt="" className="object-cover" /> : null}
      <AvatarFallback className="text-sm font-medium text-white" style={{ backgroundColor: color }}>
        {businessName.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" aria-label="Abrir menú de perfil"
          className={cn("flex w-full min-h-11 items-center rounded-lg transition-colors hover:bg-muted",
            collapsed ? "justify-center p-2" : "gap-3 px-3 py-2")}>
          {avatar(collapsed ? "size-8" : "size-9")}
          {!collapsed ? (
            <div className="flex min-w-0 flex-col items-start text-sm">
              <span className="w-full truncate text-left font-medium text-foreground">{name}</span>
              <span title={email} className="w-full truncate text-left text-xs text-muted-foreground">{email}{detail}</span>
            </div>
          ) : null}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="right" align="end" className={cn("w-56", className)}>
        <div className="flex items-center gap-3 px-2 py-2">
          {avatar("size-10")}
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-sm font-medium text-foreground">{name}</span>
            <span className="break-words text-xs text-muted-foreground"><Email value={email} />{detail}</span>
          </div>
        </div>
        <DropdownMenuSeparator />
        {children}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

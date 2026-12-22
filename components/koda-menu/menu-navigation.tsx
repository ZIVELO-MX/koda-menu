"use client"

import { useState } from "react"
import Image from "next/image"
import { ArrowLeft, BookOpen, ExternalLink, House, LogOut, Megaphone, Menu, Palette, PanelLeftClose, PanelLeftOpen, QrCode, Settings, Users } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { SidebarProfile } from "@/components/dashboard/sidebar-profile"
import { Button } from "@/components/ui/button"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

export type MenuSection = "dashboard" | "menu" | "announcements" | "qr" | "brand" | "settings" | "team"
export type MenuProfile = { name: string; email: string; photo: string | null }

type NavigationProps = {
  business: string
  profile: MenuProfile
  section: MenuSection
  onNavigate: (section: MenuSection) => void
  onSignOut?: () => void
}

const sections = [
  { value: "dashboard", label: "Panel", icon: House },
  { value: "menu", label: "Menú", icon: BookOpen },
  { value: "announcements", label: "Anuncios", icon: Megaphone },
  { value: "qr", label: "Código QR", icon: QrCode },
  { value: "brand", label: "Marca", icon: Palette },
  { value: "settings", label: "Configuración", icon: Settings },
  { value: "team", label: "Equipo", icon: Users },
] as const

function NavigationLinks({ section, onNavigate, collapsed }: Pick<NavigationProps, "section" | "onNavigate"> & { collapsed?: boolean }) {
  return (
    <nav aria-label="Secciones de Koda Menu" className="space-y-1 overflow-x-hidden overflow-y-auto p-2">
      {sections.map(({ value, label, icon: Icon }) => {
        const active = section === value
        const control = (
          <button type="button" aria-current={active ? "page" : undefined} aria-label={label} onClick={() => onNavigate(value)}
            className={cn("flex min-h-11 w-full cursor-pointer items-center rounded-lg text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              collapsed ? "justify-center px-2" : "gap-3 px-3",
              active ? "bg-primary/10 text-[#a13b16]" : "text-muted-foreground hover:bg-muted hover:text-foreground")}>
            <Icon className={cn("size-5 shrink-0", active && "text-primary")} aria-hidden />
            {!collapsed ? <span className="whitespace-nowrap">{label}</span> : null}
          </button>
        )
        return collapsed ? (
          <Tooltip key={value}>
            <TooltipTrigger asChild>{control}</TooltipTrigger>
            <TooltipContent side="right" sideOffset={8} className="bg-neutral-900 text-white motion-reduce:animate-none [&_svg]:bg-neutral-900 [&_svg]:fill-neutral-900">{label}</TooltipContent>
          </Tooltip>
        ) : (
          <div key={value}>
            {value === "dashboard" || value === "brand" ? <p className="px-3 py-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{value === "dashboard" ? "Operación" : "Negocio"}</p> : null}
            {control}
          </div>
        )
      })}
    </nav>
  )
}

function ProfileMenu({ profile, business, collapsed, onSettings, onSignOut }: {
  profile: MenuProfile
  business: string
  collapsed?: boolean
  onSettings: () => void
  onSignOut?: () => void
}) {
  return (
    <SidebarProfile name={profile.name.trim() || business} businessName={business} email={profile.email}
      color="#ff6b35" photo={profile.photo} collapsed={collapsed} className="koda-admin-light motion-reduce:animate-none">
      <DropdownMenuItem onSelect={onSettings}><Settings aria-hidden /> Configuración</DropdownMenuItem>
      {onSignOut && <>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onSignOut} className="cursor-pointer text-destructive"><LogOut aria-hidden /> Cerrar Sesión</DropdownMenuItem>
      </>}
    </SidebarProfile>
  )
}

export function MenuSidebar({ collapsed, onToggle, ...props }: NavigationProps & { collapsed: boolean; onToggle: () => void }) {
  return (
    <aside id="koda-menu-sidebar" aria-label="Barra lateral de Koda Menu"
      className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col self-start border-r bg-card motion-safe:transition-[width] motion-safe:duration-300 lg:flex", collapsed ? "w-16" : "w-64")}>
      <div className={cn("flex h-20 shrink-0 items-center overflow-hidden border-b", collapsed ? "justify-center" : "gap-2 px-4")}>
        {!collapsed ? (
          <>
            <Image src="/koda-menu/logo.svg" width={36} height={36} alt="" className="size-9 shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col">
              <p className="truncate font-semibold">Koda Menu</p>
              <p className="truncate text-xs text-muted-foreground">Carta en PDF</p>
            </div>
          </>
        ) : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button"
              className="group relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-muted focus-visible:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              aria-label={collapsed ? "Expandir menú" : "Colapsar menú"} aria-controls="koda-menu-sidebar" aria-expanded={!collapsed} onClick={onToggle}>
              {collapsed ? (
                <>
                  <Image src="/koda-menu/logo.svg" width={36} height={36} alt="" className="size-9 motion-safe:transition-opacity group-hover:opacity-0 group-focus-visible:opacity-0" />
                  <PanelLeftOpen className="absolute size-5 opacity-0 motion-safe:transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" aria-hidden />
                </>
              ) : <PanelLeftClose className="size-5" aria-hidden />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="right" sideOffset={collapsed ? 8 : 18} className="bg-neutral-900 text-white motion-reduce:animate-none [&_svg]:bg-neutral-900 [&_svg]:fill-neutral-900">
            {collapsed ? "Expandir menú" : "Colapsar menú"}
          </TooltipContent>
        </Tooltip>
      </div>
      <NavigationLinks {...props} collapsed={collapsed} />
      <div className="mt-auto shrink-0 border-t p-2"><ProfileMenu profile={props.profile} business={props.business} collapsed={collapsed} onSignOut={props.onSignOut} onSettings={() => props.onNavigate("settings")} /></div>
    </aside>
  )
}

function MobileNavigation({ section, business, profile, onNavigate, onSignOut }: NavigationProps) {
  const [open, setOpen] = useState(false)

  function navigate(next: MenuSection) {
    onNavigate(next)
    setOpen(false)
  }

  function shortcut(value: MenuSection, label: string, Icon: typeof BookOpen) {
    return (
      <button type="button" aria-current={section === value ? "page" : undefined} onClick={() => navigate(value)}
        className={cn("flex min-h-11 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-medium transition-colors",
          section === value ? "text-[#a13b16]" : "text-muted-foreground")}>
        <Icon className="size-5" aria-hidden /> {label}
      </button>
    )
  }

  return (
    <nav aria-label="Navegación móvil" className="fixed inset-x-0 bottom-0 z-50 border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="flex h-16 items-center justify-around px-2">
        {shortcut("dashboard", "Panel", House)}
        {shortcut("menu", "Carta", BookOpen)}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button type="button" aria-label="Abrir menú" className={cn("flex min-h-11 flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg px-2 text-[11px] font-medium",
              section !== "dashboard" && section !== "menu" ? "text-[#a13b16]" : "text-muted-foreground")}>
              <Menu className="size-5" aria-hidden /> Menú
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="koda-admin-light inset-0 h-dvh max-h-dvh w-full gap-0 rounded-none border-0 [&>button:last-child]:hidden data-[state=open]:duration-250 motion-reduce:animate-none motion-reduce:transition-none">
            <div className="flex shrink-0 items-center gap-3 border-b bg-card px-4 pt-[max(.75rem,env(safe-area-inset-top))] pb-3">
              <SheetClose asChild><Button type="button" variant="ghost" size="icon" aria-label="Volver"><ArrowLeft aria-hidden /></Button></SheetClose>
              <SheetTitle>Menú</SheetTitle>
              <SheetDescription className="sr-only">Secciones de Koda Menu</SheetDescription>
            </div>
            <div className="overflow-y-auto">
              <div className="flex flex-wrap items-center gap-4 border-b bg-card px-6 py-5">
                <Avatar className="size-14 shadow">
                  {profile.photo ? <AvatarImage src={profile.photo} alt="" className="object-cover" /> : null}
                  <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">{business.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{profile.name.trim() || business}</p>
                  <p className="truncate text-sm text-muted-foreground">{profile.email}</p>
                </div>
              </div>
              <div className="space-y-5 p-4">
                {[{ label: "Operación", items: sections.slice(0, 4) }, { label: "Negocio", items: sections.slice(4) }].map(group => (
                  <div key={group.label} className="space-y-2">
                    <p className="px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase">{group.label}</p>
                    <div className="grid grid-cols-2 gap-2">
                      {group.items.map(({ value, label, icon: Icon }) => (
                        <button key={value} type="button" aria-current={section === value ? "page" : undefined} onClick={() => navigate(value)}
                          className={cn("flex min-h-19 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl p-4 text-center text-xs font-medium transition-colors",
                            section === value ? "bg-accent text-accent-foreground" : "bg-muted hover:bg-muted/70")}>
                          <Icon className="size-5 text-muted-foreground" aria-hidden /> {label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                {onSignOut && <div className="border-t pt-4">
                  <Button type="button" variant="outline" className="w-full gap-2 border-destructive/30 text-destructive hover:bg-destructive/10"
                    onClick={() => { setOpen(false); onSignOut() }}>
                    <LogOut aria-hidden /> Cerrar Sesión
                  </Button>
                </div>}
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  )
}

export function MenuHeader({ publicHref, isExample, ...props }: NavigationProps & {
  publicHref?: string
  isExample: boolean
}) {
  const label = isExample ? "Abrir carta de ejemplo" : "Abrir carta publicada"
  const buttonClass = "ml-auto h-auto min-h-10 shrink whitespace-normal rounded-lg text-left shadow-none"

  return (
    <>
      <header className="material-translucido sticky top-0 z-30 flex min-h-14 items-center gap-2 bg-background/80 px-4 py-2 backdrop-blur-sm lg:min-h-18 lg:px-6 lg:py-4">
        <span className="truncate text-sm font-semibold lg:font-normal lg:text-muted-foreground">{props.business}</span>
        {publicHref ? (
          <Button asChild variant="outline" size="sm" className={buttonClass}>
            <a href={publicHref} target="_blank" rel="noreferrer">
              {label} <ExternalLink className="size-3.5 text-muted-foreground" aria-hidden />
              <span className="sr-only">Abre en otra pestaña</span>
            </a>
          </Button>
        ) : (
          <Button variant="outline" size="sm" disabled className={buttonClass}>
            {label} <ExternalLink className="size-3.5" aria-hidden />
          </Button>
        )}
      </header>
      <MobileNavigation {...props} />
    </>
  )
}

import type { ReactNode } from "react"
import { FileQuestion, type LucideIcon } from "lucide-react"
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"

export function MenuStatus({ icon: Icon, title, description, children, className = "" }: {
  icon: LucideIcon
  title: string
  description: string
  children?: ReactNode
  className?: string
}) {
  return (
    <Empty className={`rounded-2xl border border-solid bg-card ${className}`}>
      <EmptyHeader role="alert">
        <EmptyMedia variant="icon"><Icon aria-hidden /></EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {children ? <EmptyContent>{children}</EmptyContent> : null}
    </Empty>
  )
}

export const pageStatusClass = "mx-3 mt-[12svh] sm:mx-auto sm:max-w-md"

export function MenuUnavailable() {
  return <MenuStatus icon={FileQuestion} title="Carta no disponible" className={pageStatusClass}
    description="Revisa el enlace o pide al establecimiento el código QR de su carta." />
}

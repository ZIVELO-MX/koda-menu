import { MenuUnavailable } from "@/components/koda-menu/menu-status"

export default function PublicMenuNotFound() {
  return (
    <main className="forced-light min-h-screen bg-background px-0.5 py-1 sm:px-6 sm:py-8">
      <MenuUnavailable />
    </main>
  )
}

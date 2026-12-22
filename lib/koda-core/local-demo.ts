import { readdir, readFile, rm } from "node:fs/promises"
import { join } from "node:path"
import { randomUUID } from "node:crypto"
import { loadExamplePublication } from "@/lib/koda-menu/examples"
import type { PdfPublication } from "@/lib/koda-menu/managed-publication"
import { coreOrigin, panelOrigin } from "@/lib/koda-menu/origins"
import { publicationSlug, publicationStore, readPublication, writePublication } from "@/lib/koda-menu/publication-store"
import { demoMenuSlug } from "@/lib/koda-menu/urls"
import { localDemoProfiles, type LocalDemoProfile } from "./local-demo-profiles"

const loopback = ["localhost", "127.0.0.1", "[::1]"]

/** Los perfiles de prueba solo existen en desarrollo, con el panel y Core en loopback. */
export function localDemoEnabled(host: string | null) {
  if (process.env.NODE_ENV !== "development" || !process.env.KODA_MENU_LOCAL_DEMO_PASSWORD || !host) return false
  const panel = panelOrigin()
  const core = coreOrigin()
  if (!panel || !core || ![panel, core].every(origin => loopback.includes(new URL(origin).hostname))) return false
  return new URL(panel).host === host.toLowerCase()
}

export function sharedLocalDemoEnabled() {
  return process.env.NODE_ENV === "development" && process.env.KODA_LOCAL_SHARED_CORE === "true"
}

export function localDemoPassword() {
  return process.env.KODA_MENU_LOCAL_DEMO_PASSWORD ?? ""
}

/**
 * Deja el perfil Negocio con la carta de ejemplo publicada en el
 * almacenamiento local si aún no tiene una.
 */
export async function prepareLocalDemo(profile: LocalDemoProfile) {
  const store = publicationStore()
  if (!store || !("directory" in store)) return
  if (profile === "onboarding" && process.env.KODA_LOCAL_SHARED_CORE === "true") {
    // Core reinicia la activación; aquí se borra la carta de prueba completa:
    // su registro, sus archivos y la liga pública que apunta a ella.
    const slug = publicationSlug("demo-onboarding")
    const aliases = join(store.directory, "publications", "aliases")
    for (const alias of await readdir(aliases).catch(() => [])) {
      const path = join(aliases, alias)
      if ((await readFile(path, "utf8").catch(() => "")) === slug) await rm(path, { force: true })
    }
    await rm(join(store.directory, "media", slug), { recursive: true, force: true })
    await rm(join(store.directory, "publications", `${slug}.json`), { force: true })
    return
  }
  const businessId = localDemoProfiles[profile].businessId
  if (!businessId) return
  const slug = publicationSlug(businessId)
  if (await readPublication(store, slug)) return
  const menu = await loadExamplePublication(demoMenuSlug)
  if (!menu || menu.format === "digital") return
  await writePublication(store, { slug, version: randomUUID(), paused: false, menu: menu as PdfPublication })
}

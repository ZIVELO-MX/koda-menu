import { notFound } from "next/navigation"
import { loadExamplePublication } from "./examples"
import { managedSlugPattern } from "./managed-publication"
import { publicationStore, readPublication, readPublicSlug } from "./publication-store"

export async function readPublicMenu(slug: string) {
  const store = publicationStore()
  const direct = managedSlugPattern.test(slug)
  const target = direct ? slug : store && await readPublicSlug(store, slug)
  if (target) {
    const publication = store && (await readPublication(store, target))?.record
    if (!publication || (!direct && publication.publicSlug !== slug)) notFound()
    return { key: publication.version, managed: true, example: publication.paused ? undefined : publication.menu }
  }

  const example = await loadExamplePublication(slug)
  // Sin almacenamiento, los enlaces autocontenidos (`/m/<slug>#v1.…`) solo se
  // resuelven al leer el fragmento en el navegador.
  if (!example && store) notFound()
  return { key: slug, example }
}

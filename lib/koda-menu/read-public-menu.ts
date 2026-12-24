import { cache } from "react"
import { loadExamplePublication } from "./examples"
import { managedSlugPattern } from "./managed-publication"
import { publicationStore, readPublication, readPublicSlug } from "./publication-store"

/** `undefined` si la carta no existe. La página y su título comparten la misma lectura. */
export const findPublicMenu = cache(async (slug: string) => {
  const store = publicationStore()
  const direct = managedSlugPattern.test(slug)
  const target = direct ? slug : store && await readPublicSlug(store, slug)
  if (target) {
    const publication = store && (await readPublication(store, target))?.record
    if (!publication || (!direct && publication.publicSlug !== slug)) return
    return { key: publication.version, name: publication.menu.name, managed: true, example: publication.paused ? undefined : publication.menu }
  }

  const example = await loadExamplePublication(slug)
  // Sin almacenamiento, los enlaces autocontenidos (`/m/<slug>#v1.…`) solo se
  // resuelven al leer el fragmento en el navegador.
  if (!example && store) return
  return { key: slug, name: example?.name, example }
})

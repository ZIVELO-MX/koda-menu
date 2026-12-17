import { notFound } from "next/navigation"
import { loadExamplePublication } from "./examples"
import { managedSlugPattern } from "./managed-publication"
import { publicationStore, readPublication } from "./publication-store"

export async function readPublicMenu(slug: string, legacy = false) {
  if (managedSlugPattern.test(slug)) {
    const store = publicationStore()
    const publication = store && (await readPublication(store, slug))?.record
    if (!publication) notFound()
    return { key: publication.version, managed: true, example: publication.paused ? undefined : publication.menu }
  }

  const example = await loadExamplePublication(slug)
  // Legacy self-contained links can only be resolved after reading the browser fragment.
  if (!example && !legacy) notFound()
  return { key: slug, example }
}

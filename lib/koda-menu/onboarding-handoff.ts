import type { MenuDraft } from "./model"

// Lleva el PDF que se subió en /onboarding al panel en /. El PDF puede pesar
// varios MB, así que va en IndexedDB del navegador y no en sessionStorage. Se
// borra en cuanto el panel lo toma.
type OnboardingPdf = NonNullable<MenuDraft["pdf"]>

const database = "koda-menu-onboarding"
const storeName = "pdf"

function open() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(database, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(storeName)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>) {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = action(db.transaction(storeName, mode).objectStore(storeName))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

export function saveOnboardingPdf(businessId: string, pdf: OnboardingPdf) {
  return run("readwrite", store => store.put(pdf, businessId))
}

export async function takeOnboardingPdf(businessId: string): Promise<OnboardingPdf | undefined> {
  const pdf = await run<OnboardingPdf | undefined>("readonly", store => store.get(businessId))
  if (pdf) await run("readwrite", store => store.delete(businessId))
  return pdf
}

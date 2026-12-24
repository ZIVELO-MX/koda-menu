// Modo remoto: comprueba que el despliegue de Menu esté arriba. No hace pruebas
// de seguridad ni funcionales; esas las lleva Raúl.
//   pnpm remote:check
//   KODA_MENU_PANEL_URL=https://… KODA_MENU_PUBLIC_URL=https://… \
//   KODA_MENU_PUBLIC_SLUG=<slug> KODA_CORE_URL=https://… pnpm remote:check
const panel = new URL(process.env.KODA_MENU_PANEL_URL ?? "https://app.menu.holakoda.com")
const publicSite = new URL(process.env.KODA_MENU_PUBLIC_URL ?? "https://menu.holakoda.com")
const slug = process.env.KODA_MENU_PUBLIC_SLUG
const core = process.env.KODA_CORE_URL ? new URL(process.env.KODA_CORE_URL) : null

const checks = [
  // Sin sesión, el panel manda a /login: cualquier respuesta menor a 400 sirve.
  { name: "El panel responde en /", url: new URL("/", panel), ok: status => status < 400 },
  { name: "El panel sirve /login", url: new URL("/login", panel), ok: status => status === 200 },
  { name: "La landing responde", url: new URL("/", publicSite), ok: status => status < 400 },
  ...(slug ? [{ name: `La carta /m/${slug} responde`, url: new URL(`/m/${encodeURIComponent(slug)}`, publicSite), ok: status => status === 200 }] : []),
  // Sin sesión, Core debe pedirla: un 401 prueba que el servicio responde.
  ...(core ? [{ name: "Koda Core responde en /v1/me", url: new URL("/v1/me", core), ok: status => status === 401 }] : []),
]

// La carta de ejemplo pide sus archivos al dominio público, que los reenvía a
// Menu: si falta una regla en la landing, la página abre pero sin imágenes.
const demo = new URL("/m/cafe-hola-koda", publicSite)
const demoPage = await fetch(demo, { signal: AbortSignal.timeout(10_000) }).then(response => response.text(), () => "")
const demoFiles = [...new Set(demoPage.match(/\/koda-menu\/[\w-]+\.(?:webp|pdf|svg)/g))]
checks.push(
  { name: "La carta de ejemplo incluye sus archivos", url: demo, ok: status => status === 200 && demoFiles.length > 0 },
  ...demoFiles.map(file => ({ name: `La carta de ejemplo carga ${file}`, url: new URL(file, publicSite), ok: status => status === 200 })),
)

let failed = false
for (const check of checks) {
  const started = Date.now()
  try {
    const response = await fetch(check.url, { redirect: "manual", signal: AbortSignal.timeout(10_000) })
    const passed = check.ok(response.status)
    failed ||= !passed
    console.log(`${passed ? "✓" : "✗"} ${check.name}: ${response.status} en ${Date.now() - started} ms`)
  } catch (error) {
    failed = true
    console.log(`✗ ${check.name}: ${error instanceof Error ? error.message : "sin respuesta"}`)
  }
}
if (!slug) console.log("· No se revisó una carta pública: define KODA_MENU_PUBLIC_SLUG con una publicada.")
if (!core) console.log("· Koda Core no se revisó: define KODA_CORE_URL con su origen remoto.")
process.exitCode = failed ? 1 : 0

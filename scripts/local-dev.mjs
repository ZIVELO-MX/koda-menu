// Modo local de Koda Menu, como el de Koda Fidelity.
//   pnpm local:dev              Menu con los ejemplos, sin Koda Core
//   pnpm local:dev --core       Menu con Core compartido
//   pnpm local:dev --core-mock  Menu con el Koda Core simulado y los perfiles Demos
//   pnpm local:stop             detiene el Core simulado y conserva los datos
// El puerto del panel es 3001 (Fidelity usa 3000); se cambia con --port <n>.
import { spawn, spawnSync } from "node:child_process"
import { existsSync, mkdirSync } from "node:fs"
import { resolve } from "node:path"
import { loadEnvFile } from "node:process"

const args = process.argv.slice(2)
const mode = args[0] === "stop" ? "stop" : "dev"
const coreMock = args.includes("--core-mock")
const useCore = args.includes("--core")
const sharedCoreUrl = "http://localhost:3100"
const portArg = args.indexOf("--port")
const port = portArg >= 0 ? Number(args[portArg + 1]) : 3001
const appUrl = `http://localhost:${port}`
const coreUrl = "http://localhost:3101"
const mockContainer = "koda-menu-core-mock"
const mockVolume = "koda-menu-core-mock-data"

function run(command, commandArgs) {
  const result = spawnSync(command, commandArgs, { stdio: "inherit" })
  if (result.error) throw result.error
  if (result.status !== 0) throw new Error(`${command} ${commandArgs.join(" ")} terminó con ${result.status}`)
}

if (mode === "stop") {
  spawnSync("docker", ["stop", mockContainer], { stdio: "inherit" })
  process.exit(0)
}
if (!Number.isInteger(port) || port <= 0) throw new Error("Usa --port con un número de puerto.")

if (existsSync(".env.development.local")) loadEnvFile(".env.development.local")
process.env.KODA_MENU_LOCAL_DEMO_PASSWORD = process.env.KODA_LOCAL_DEMO_PASSWORD ?? process.env.KODA_MENU_LOCAL_DEMO_PASSWORD ?? ""
const store = resolve(".local/store")
mkdirSync(store, { recursive: true })

// El entorno del proceso gana sobre los archivos .env de Next.
const env = {
  ...process.env,
  KODA_MENU_PANEL_ORIGIN: appUrl,
  KODA_MENU_PUBLIC_ORIGIN: appUrl,
  KODA_MENU_LOCAL_STORE: store,
  KODA_CORE_URL: "",
  NEXT_TELEMETRY_DISABLED: "1",
}

function mockRunning() {
  const state = spawnSync("docker", ["inspect", "--format", "{{.State.Running}}", mockContainer], { encoding: "utf8" })
  return state.status !== 0 || state.stdout.trim() === "true"
}

// Colima (y Docker Desktop, según su configuración) solo comparte algunas
// carpetas con su máquina virtual; fuera de ellas el contenedor ve el montaje vacío.
function mockStopped() {
  const logs = spawnSync("docker", ["logs", "--tail", "20", mockContainer], { encoding: "utf8" })
  const output = `${logs.stdout}${logs.stderr}`
  if (output.includes("Cannot find module '/app/server.mjs'")) {
    console.error(`Docker no ve la carpeta ${resolve("local/koda-core-mock")}.`)
    console.error("Colima solo comparte tu carpeta personal ($HOME) por omisión, así que un checkout en /tmp u otra ruta no llega al contenedor.")
    console.error("Mueve el checkout dentro de $HOME o agrega su carpeta en «mounts» de Colima (colima start --edit) y vuelve a intentarlo.")
  } else {
    console.error("El Koda Core simulado se detuvo al arrancar. Sus últimos mensajes:")
    console.error(output.trim())
  }
  process.exit(1)
}

async function startCoreMock() {
  if ((process.env.KODA_MENU_LOCAL_DEMO_PASSWORD ?? "").length < 12) {
    console.error("Define KODA_MENU_LOCAL_DEMO_PASSWORD (12 caracteres o más) en .env.development.local para los perfiles Demos:")
    console.error("  printf 'KODA_MENU_LOCAL_DEMO_PASSWORD=%s\\n' \"$(openssl rand -hex 16)\" >> .env.development.local")
    process.exit(1)
  }
  run("docker", ["info", "--format", "{{.ServerVersion}}"])
  // Se recrea en cada arranque para tomar el código y la contraseña actuales;
  // el estado vive en un volumen y se conserva.
  spawnSync("docker", ["rm", "--force", mockContainer], { stdio: "ignore" })
  run("docker", ["run", "--detach", "--name", mockContainer, "--publish", "127.0.0.1:3101:3101",
    "--env", "KODA_MENU_LOCAL_DEMO_PASSWORD", "--volume", `${resolve("local/koda-core-mock")}:/app:ro`,
    "--volume", `${mockVolume}:/data`, "node:22-alpine", "node", "/app/server.mjs"])
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      if ((await fetch(new URL("/health", coreUrl))).ok) return
    } catch {}
    if (!mockRunning()) mockStopped()
    await new Promise(done => setTimeout(done, 1000))
  }
  throw new Error("El Koda Core simulado no respondió en 30 segundos")
}

let sharedCore = false
if (useCore) {
  try {
    const reply = await fetch(new URL("/health", sharedCoreUrl), { signal: AbortSignal.timeout(2000) })
    sharedCore = reply.ok && ["demo", "demo-amplify"].includes((await reply.json()).mode)
  } catch {}
}
if (sharedCore) {
  env.KODA_CORE_URL = sharedCoreUrl
  env.KODA_LOCAL_SHARED_CORE = "true"
  console.log(`Koda Core compartido: ${sharedCoreUrl}`)
} else if (coreMock || useCore) {
  if (useCore) console.log("Core compartido no disponible. Se usará el simulado local.")
  await startCoreMock()
  env.KODA_CORE_URL = coreUrl
  console.log(`Koda Core simulado: ${coreUrl}. Entra en ${appUrl} y elige un perfil en Demos.`)
} else {
  console.log(`Koda Core desactivado: ${appUrl} abre el panel con los ejemplos. Usa --core-mock para los perfiles.`)
}

const next = spawn("pnpm", ["exec", "next", "dev", ...(args.includes("--webpack") ? ["--webpack"] : []), "--hostname", "localhost", "--port", String(port)], { stdio: "inherit", env })
next.once("exit", code => { process.exitCode = code ?? 1 })
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => next.kill(signal))

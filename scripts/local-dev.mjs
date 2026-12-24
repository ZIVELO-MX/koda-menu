// Modo local de Koda Menu, como el de Koda Fidelity.
//   pnpm local:dev              Menu con los ejemplos, sin Koda Core
//   pnpm local:dev --core       Menu con Koda Core en el 3100: usa el que ya corre,
//                               arranca ../koda-core o, si no hay, el simulador
//   pnpm local:dev --core-mock  Menu con el Koda Core simulado en el 3100
//   pnpm local:stop             detiene el simulador y conserva sus datos
// El puerto del panel es 3001 (Fidelity usa 3000); se cambia con --port <n>.
import { spawn, spawnSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { resolve } from "node:path"
import { loadEnvFile } from "node:process"

const args = process.argv.slice(2)
const mode = args[0] === "stop" ? "stop" : "dev"
const coreMock = args.includes("--core-mock")
const useCore = args.includes("--core")
const portArg = args.indexOf("--port")
const port = portArg >= 0 ? Number(args[portArg + 1]) : 3001
const appUrl = `http://localhost:${port}`
// Core y el simulador usan el mismo puerto: el primero que arranca sirve a Menu y a Fidelity.
// KODA_CORE_PORT lo cambia solo para pruebas aisladas.
const corePort = String(Number(process.env.KODA_CORE_PORT ?? 3100))
const coreUrl = `http://localhost:${corePort}`
const coreRoot = resolve(process.env.KODA_CORE_CHECKOUT ?? "../koda-core")
const coreStartTimeout = 30_000
const healthInterval = 5_000
const mockContainer = "koda-menu-core-mock"
const mockVolume = "koda-menu-core-mock-data"
// Core escribe aquí los subjects de las cuentas demo. Si Core ya sirvió en este
// arranque y luego cae, el simulador los toma para que las cuentas conserven sus IDs.
const coreSubjectsFile = resolve(coreRoot, ".local/core-demo-subjects.json")
let coreSubjects = false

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
// Solo para las cuentas demo; Core, el simulador y Fidelity usan el mismo valor.
const demoPassword = process.env.KODA_LOCAL_DEMO_PASSWORD || "Koda1234!"
const store = resolve(".local/store")
mkdirSync(store, { recursive: true })

// El entorno del proceso gana sobre los archivos .env de Next.
const env = {
  ...process.env,
  KODA_MENU_PANEL_ORIGIN: appUrl,
  KODA_MENU_PUBLIC_ORIGIN: appUrl,
  KODA_MENU_LOCAL_STORE: store,
  KODA_MENU_LOCAL_DEMO_PASSWORD: demoPassword,
  KODA_CORE_URL: "",
  NEXT_TELEMETRY_DISABLED: "1",
}

/** Qué responde en el 3100: "core", "simulador" o nada. */
async function coreHealth(timeout = 2000) {
  try {
    const reply = await fetch(new URL("/health", coreUrl), { signal: AbortSignal.timeout(timeout) })
    if (!reply.ok) return
    const body = await reply.json()
    if (body?.mock === true) return "simulador"
    if (["demo", "demo-amplify"].includes(body?.mode)) return "core"
  } catch {}
}

const pause = ms => new Promise(done => setTimeout(done, ms))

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

/** Levanta el simulador en el 3100, o usa el que ya esté ahí (el de Fidelity, por ejemplo). */
async function startCoreMock() {
  if (await coreHealth() === "simulador") return
  run("docker", ["info", "--format", "{{.ServerVersion}}"])
  // Se recrea para tomar el código y la contraseña actuales; el estado vive en un volumen.
  spawnSync("docker", ["rm", "--force", mockContainer], { stdio: "ignore" })
  const started = spawnSync("docker", ["run", "--detach", "--name", mockContainer, "--publish", `127.0.0.1:${corePort}:${corePort}`,
    "--env", `PORT=${corePort}`, "--env", "HOST=0.0.0.0", "--env", `KODA_LOCAL_DEMO_PASSWORD=${demoPassword}`,
    ...(coreSubjects && existsSync(coreSubjectsFile) ? ["--env", `KODA_DEMO_SUBJECTS=${readFileSync(coreSubjectsFile, "utf8")}`] : []),
    "--volume", `${resolve("local/koda-core-mock")}:/app:ro`,
    "--volume", `${mockVolume}:/data`, "node:22-alpine", "node", "/app/server.mjs"], { encoding: "utf8" })
  if (started.status !== 0) {
    // Otro proceso tomó el 3100 mientras tanto: sirve si responde como Core.
    spawnSync("docker", ["rm", "--force", mockContainer], { stdio: "ignore" })
    if (await waitForCore(10_000)) return
    throw new Error(`No se pudo levantar el simulador en el ${corePort}: ${started.stderr.trim()}`)
  }
  const deadline = Date.now() + coreStartTimeout
  while (Date.now() < deadline) {
    if (await coreHealth(Math.min(2000, deadline - Date.now()))) return
    if (!mockRunning()) mockStopped()
    await pause(Math.min(1000, Math.max(0, deadline - Date.now())))
  }
  throw new Error("El Koda Core simulado no respondió en 30 segundos")
}

async function waitForCore(timeout) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    if (await coreHealth(Math.min(2000, deadline - Date.now()))) return true
    await pause(Math.min(1000, Math.max(0, deadline - Date.now())))
  }
  return false
}

/** El arranque local de ../koda-core: `local:dev` cuando exista, si no `demo`. */
function coreScript() {
  try {
    const { scripts = {} } = JSON.parse(readFileSync(resolve(coreRoot, "package.json"), "utf8"))
    return ["local:dev", "demo"].find(name => scripts[name])
  } catch {}
}

let core
function stopCore(signal = "SIGTERM") {
  if (!core || core.exitCode !== null || core.signalCode !== null) return
  // npm deja a Core como proceso hijo: se detiene el grupo completo.
  try { process.kill(-core.pid, signal) } catch {}
}

/** Arranca Core desde su checkout. Un solo plazo de 30 s cubre sondas y pausas. */
async function startCore(script) {
  console.log(`Arrancando Koda Core desde ${coreRoot} (npm run ${script})…`)
  const started = Date.now()
  core = spawn("npm", ["run", script], {
    cwd: coreRoot, stdio: "inherit", detached: true,
    // Con KODA_MENU_ORIGIN, el arranque local de Core también acepta
    // `${appUrl}/reset-password` como destino del enlace de recuperación.
    env: { ...process.env, KODA_DEMO_PORT: corePort, KODA_MENU_ORIGIN: appUrl, KODA_LOCAL_DEMO_PASSWORD: demoPassword },
  })
  let exited = false
  let onExit
  const exit = new Promise(done => { onExit = done })
  core.once("error", () => { exited = true; onExit() })
  core.once("exit", () => { exited = true; onExit() })
  const deadline = started + coreStartTimeout
  while (!exited && Date.now() < deadline) {
    if (await coreHealth(Math.min(2000, Math.max(1, deadline - Date.now()))) === "core") return true
    const wait = Math.min(1000, deadline - Date.now())
    if (wait > 0) await Promise.race([pause(wait), exit])
  }
  const waited = ((Date.now() - started) / 1000).toFixed(1)
  console.error(exited ? `Koda Core terminó antes de responder (${waited} s).` : `Koda Core no respondió en ${waited} s.`)
  stopCore()
  core = undefined
  return false
}

let source
if (useCore || coreMock) {
  const running = coreMock ? undefined : await coreHealth()
  const script = running || coreMock ? undefined : coreScript()
  if (running) {
    source = running
  } else if (script && await startCore(script)) {
    source = "core"
  } else {
    if (useCore && !script) console.log(`No se encontró el checkout de Koda Core en ${coreRoot}.`)
    if (useCore) console.log("Se usará el Koda Core simulado.")
    await startCoreMock()
    source = "simulador"
  }
  coreSubjects = source === "core"
  env.KODA_CORE_URL = coreUrl
  // Core y el simulador siguen el mismo contrato y las mismas cuentas demo.
  env.KODA_LOCAL_SHARED_CORE = "true"
  console.log(`Koda Core ${source === "core" ? "" : "simulado "}en ${coreUrl}. Entra en ${appUrl} y elige un perfil en Demos.`)
} else {
  console.log(`Koda Core desactivado: ${appUrl} abre el panel con los ejemplos. Usa --core para los perfiles.`)
}

const next = spawn("pnpm", ["exec", "next", "dev", ...(args.includes("--webpack") ? ["--webpack"] : []), "--hostname", "localhost", "--port", String(port)], { stdio: "inherit", env })
next.once("exit", code => {
  clearInterval(monitor)
  stopCore()
  process.exitCode = code ?? 1
})
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => {
  stopCore(signal)
  next.kill(signal)
})

// Cambio en caliente: si Core deja de responder, el simulador toma el 3100 sin
// reiniciar Next. Las sesiones no pasan de uno a otro, así que hay que volver a entrar.
let failures = 0
let switching = false
const monitor = source && setInterval(async () => {
  if (switching) return
  if (await coreHealth()) {
    failures = 0
    return
  }
  if (++failures < 2) return
  switching = true
  console.error(`Koda Core dejó de responder en ${coreUrl}. Se levanta el simulador; vuelve a entrar en ${appUrl}.`)
  try {
    stopCore()
    core = undefined
    await startCoreMock()
    source = "simulador"
    failures = 0
    console.log(`Koda Core simulado en ${coreUrl}.`)
  } catch (error) {
    console.error(error.message)
  } finally {
    switching = false
  }
}, healthInterval)

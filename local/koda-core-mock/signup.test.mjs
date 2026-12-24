import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import test from "node:test"
import { cumpleLasReglas } from "../../lib/reglas-de-contrasena.ts"
import { authPolicy } from "./team.mjs"

test("el simulador responde igual a un correo nuevo y a uno con cuenta", async t => {
  const directory = await mkdtemp(join(tmpdir(), "koda-core-mock-"))
  const port = 20_000 + Math.floor(Math.random() * 20_000)
  const origin = "http://localhost:3001"
  let log = ""
  const mock = spawn(process.execPath, [new URL("./server.mjs", import.meta.url).pathname], {
    env: { ...process.env, PORT: String(port), STATE_FILE: join(directory, "state.json"), KODA_MENU_ORIGIN: origin, KODA_FIDELITY_SIGNUP_TOKEN: "prueba" },
  })
  mock.stdout.on("data", chunk => { log += chunk })
  t.after(async () => {
    mock.kill()
    await rm(directory, { recursive: true, force: true })
  })
  while (!log.includes("Koda Core simulado")) await new Promise(done => setTimeout(done, 20))

  const signup = async headers => {
    const reply = await fetch(`http://127.0.0.1:${port}/v1/session/signup`, {
      method: "POST", headers: { Origin: origin, ...headers },
      body: JSON.stringify({ email: "ana@example.test", name: "Ana", password: "Clave-Segura1" }),
    })
    return [reply.status, await reply.json()]
  }
  assert.deepEqual(await signup(), [202, { ok: true }])
  assert.deepEqual(await signup(), [202, { ok: true }])
  assert.deepEqual(await signup({ Authorization: "Bearer prueba" }), [202, { ok: true, created: false }])
  assert.match(log, /Ya tienes una cuenta de Koda con ana@example\.test/)
})

test("las pantallas aplican las reglas de contraseña que publica Core", () => {
  const cumple = clave => cumpleLasReglas(authPolicy.passwordRules, clave)
  assert.deepEqual(["Clave-Segura1", "corta1!", "clave-segura1", "ClaveSegura1", ""].map(cumple), [true, false, false, false, false])
  assert.equal(cumpleLasReglas([], "corta"), true)
})

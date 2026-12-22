# Entorno de desarrollo

Koda Menu se trabaja en dos modos, como Koda Fidelity: **local**, con lo
necesario en Docker en tu máquina, y **remoto**, el entorno desplegado. Usa
Node.js 22.18 o posterior, pnpm 11 y, para el Core simulado, Docker en
ejecución (Colima sirve: el modo local usa `docker run`, no Compose).
Colima solo comparte tu carpeta personal (`$HOME`) por omisión: con un
checkout en `/tmp` u otra ruta, el simulado no ve su código y el comando se
detiene con un aviso. Mueve el checkout dentro de `$HOME` o agrega su carpeta
en `mounts` (`colima start --edit`).

```sh
pnpm install --frozen-lockfile
```

## Modos de trabajo

### Local

```sh
pnpm local:dev              # panel con los ejemplos, sin Koda Core
pnpm local:dev --core       # panel con Koda Core y los perfiles Demos
pnpm local:dev --core-mock  # igual, pero directo con el Koda Core simulado
pnpm local:stop             # detiene el Core simulado y conserva sus datos
```

El panel abre en http://localhost:3001; Fidelity usa el 3000. `--port <n>`
cambia el puerto. El comando fija los orígenes del panel y de las cartas
públicas en ese puerto y guarda las publicaciones en `.local/store`, así que
no se pierden al recargar ni al reiniciar. Las cartas públicas abren en
`/m/<slug>` del mismo origen.

Sin `--core` ni `--core-mock`, Koda Core queda apagado: el panel muestra los
negocios de ejemplo sin inicio de sesión.

**Koda Core en el 3100.** Con `--core`, Menu no depende de Fidelity. Busca
Core en http://localhost:3100, en este orden:

1. Si ya responde (Core o el simulador que levantó Fidelity), lo usa.
2. Si no, arranca Core desde su checkout, `../koda-core` (o la ruta en
   `KODA_CORE_CHECKOUT`), con `npm run local:dev`, o con `npm run demo` si ese
   checkout aún no tiene `local:dev`.
3. Si no hay checkout, si Core termina antes de responder o si no responde en
   30 s (un solo plazo para sondas y pausas), levanta el simulador.

Mientras Menu corre, revisa `/health` cada 5 s. Si Core deja de responder dos
veces seguidas, levanta el simulador en el mismo puerto sin reiniciar Next.
Las sesiones no pasan de uno a otro: hay que volver a entrar con **Demos**.
El Core local (`npm run local:dev`) acepta cualquier origen HTTP de loopback,
así que Menu funciona con otro `--port`. El demo heredado (`npm run demo`)
solo acepta `KODA_MENU_ORIGIN`, http://localhost:3001 por defecto: cuando Menu
lo arranca le pasa su origen, pero si ya estaba encendido hay que usar el 3001.

**Koda Core simulado.** Es el contenedor `koda-menu-core-mock`
(`local/koda-core-mock/server.mjs`), que escucha en `127.0.0.1:3100`. Sigue el
contrato v1 de Auth de Core (`docs/auth-contract.md` en koda-core): las mismas
cuentas demo, `GET /v1/me` con `user` y `businesses`, el perfil del negocio,
la activación de productos, `POST /v1/demo/reset` (`204`) y el reinicio de
perfiles al entrar. Como Core, exige un `Origin` de loopback en las escrituras
y responde con `Cache-Control: private, no-store`.

- **Registro:** `202 { ok: true }` sin cookie. Sin correo, da la cuenta por
  verificada: después del aviso de Menu se puede entrar con ella.
- **Recuperación:** la solicitud responde `202` y escribe en el registro del
  contenedor (`docker logs koda-menu-core-mock`) el enlace con un token de un
  solo uso que vence en una hora. `redirectTo` debe ser del mismo origen que
  la solicitud. Un token inválido, vencido o reutilizado da
  `400 INVALID_PASSWORD_RESET`.

Los IDs de las cuentas demo son los subjects de Core. Si Core sirvió en ese
arranque y luego cae, el simulador toma los que Core escribió en
`.local/core-demo-subjects.json` de su checkout. Sin Core, usa los fijos de
`local/koda-core-mock/demo-subjects.json`, los mismos que el simulador de
Fidelity. Al arrancar, actualiza el ID de las cuentas demo ya guardadas.

Los negocios se guardan en el volumen
`koda-menu-core-mock-data`. El contenedor se recrea en cada arranque para
tomar el código actual. Si el 3100 ya tiene un simulador, por ejemplo el de
Fidelity, Menu lo usa. No valida identidades reales: solo escucha en loopback.
Fidelity usará el mismo contrato; si cambian rutas o respuestas, hay que
avisar a quien mantiene su simulador.

**Contraseña demo.** Las cuentas demo usan `Koda1234!`, el mismo valor que
Core y Fidelity. Se cambia con `KODA_LOCAL_DEMO_PASSWORD` en el entorno o en
`.env.development.local`; tiene que coincidir con la de Core.

**Perfiles de prueba.** En `/login`, **Demos** entra con una cuenta demo de
Core:

| Perfil | Punto de partida |
| --- | --- |
| **Negocio** | Café Hola Koda, con Menu activo y su carta publicada. Entra directo al panel. |
| **Onboarding** | Negocio Nuevo, con Fidelity activo y Menu pendiente. Cada vez que se elige, Core desactiva Menu, Menu borra la carta de prueba de ese negocio y el perfil empieza en `/onboarding`. |
| **Alta nueva** | Cuenta Koda sin negocio. Cada vez que se elige, Core borra el negocio que haya creado, y el perfil registra uno desde cero en `/onboarding`. |

Core también siembra `sellador.demo` y `cliente.demo`, pero son roles de
Fidelity: Menu no los ofrece. Para cambiar de perfil, usa **Cerrar Sesión** en
el menú de perfil. `/signup` registra una cuenta en Core y Menu muestra el
mismo aviso exista o no la cuenta, sin intentar entrar. Con el Core local llega
a su Mailpit un correo de verificación, o el de cómo entrar si la cuenta ya
existe. El simulador escribe ese segundo aviso en su registro. El enlace de
verificación vuelve a `/login` y, después de verificar, la cuenta entra a
`/onboarding`. En producción no se exige verificar y ese correo no sale.

**Recuperar la contraseña.** En el paso de contraseña de `/login`, **¿Olvidaste
tu contraseña?** lleva a `/forgot-password`, que pide el enlace a Core. El
correo vuelve a `/reset-password`, donde se elige la contraseña nueva; Core
cierra las sesiones abiertas y Menu pide volver a entrar. Core solo acepta
destinos registrados en `KODA_PASSWORD_RESET_REDIRECTS`. Si no se define, el
arranque local de Core registra `<KODA_MENU_ORIGIN>/reset-password` (y la URL de
Fidelity). Cuando Menu arranca Core le pasa su origen; un Core que ya estaba
encendido cubre el 3001, el origen que le pasa Fidelity. El demo heredado de Core
(`npm run demo`) rechaza el registro con `403 SIGNUP_DISABLED`, y Menu lleva
entonces a **Demos → Alta nueva**.

Los perfiles solo existen en desarrollo, con el panel y Core en loopback
(`lib/koda-core/local-demo.ts`). Que Fidelity reconozca una cuenta Koda creada
en Menu, y al revés, queda pendiente y fuera de v0.1.0.

**Eventos.** Con el perfil Negocio, el panel muestra el botón **Eventos**, como en Fidelity. **Cambiar la carta** publica otra versión del PDF de Café Hola Koda con la misma liga y el mismo QR, como si alguien actualizara la carta. **Restablecer la carta** vuelve a la carta de ejemplo. Solo existe en modo local y para el administrador de `demo-negocio`.

### Remoto

El entorno desplegado es el panel en https://app.menu.holakoda.com y las
cartas públicas en https://menu.holakoda.com/m/<slug>, con Core real.
`pnpm remote:check` solo comprueba que el despliegue responda. Las pruebas y
la revisión de seguridad las lleva Raúl.

### `pnpm dev`

Arranca Next.js en el puerto 3000 con la configuración de tus archivos
`.env*`. Sin `KODA_CORE_URL` ni almacenamiento, el panel usa los ejemplos en
memoria y enlaces autocontenidos. Para trabajar con datos persistentes y
perfiles, usa `pnpm local:dev`.

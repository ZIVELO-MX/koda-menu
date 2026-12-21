# Entorno de desarrollo

Koda Menu se trabaja en dos modos, como Koda Fidelity: **local**, con lo
necesario en Docker en tu máquina, y **remoto**, el entorno desplegado. Usa
Node.js 22.18 o posterior, pnpm 11 y, para el Core simulado, Docker en
ejecución (Colima sirve: el modo local usa `docker run`, no Compose).

```sh
pnpm install --frozen-lockfile
```

## Modos de trabajo

### Local

```sh
pnpm local:dev              # panel con los ejemplos, sin Koda Core
pnpm local:dev --core-mock  # panel con el Koda Core simulado y los perfiles Demos
pnpm local:stop             # detiene el Core simulado y conserva sus datos
```

El panel abre en http://localhost:3001; Fidelity usa el 3000. `--port <n>`
cambia el puerto. El comando fija los orígenes del panel y de las cartas
públicas en ese puerto y guarda las publicaciones en `.local/store`, así que
no se pierden al recargar ni al reiniciar. Las cartas públicas abren en
`/m/<slug>` del mismo origen.

Sin `--core-mock`, Koda Core queda apagado: el panel muestra los negocios de
ejemplo sin inicio de sesión.

**Koda Core simulado.** Con `--core-mock`, el comando levanta con
`docker run` el contenedor `koda-menu-core-mock` en http://localhost:3101
(`local/koda-core-mock/server.mjs`), y la app recibe `KODA_CORE_URL` con ese
origen. Solo escucha en loopback. Imita lo que usa Menu: registro, inicio y
cierre de sesión, `GET /v1/me`, `POST /v1/businesses`, el perfil del negocio y
la activación de Menu. Las cuentas y negocios se guardan en el volumen
`koda-menu-core-mock-data` y se conservan entre reinicios. El contenedor se
recrea en cada arranque para tomar el código actual. El simulado da por
confirmado el correo al registrar, porque la confirmación sigue pendiente.
No valida identidades ni permisos reales: eso solo se prueba con Core real en
el entorno remoto.

Necesita `KODA_MENU_LOCAL_DEMO_PASSWORD` en `.env.development.local`:

```sh
printf 'KODA_MENU_LOCAL_DEMO_PASSWORD=%s\n' "$(openssl rand -hex 16)" >> .env.development.local
```

**Perfiles de prueba.** En `/login`, **Demos** entra con un perfil del Core
simulado:

| Perfil | Punto de partida |
| --- | --- |
| **Negocio** | Negocio con Menu activo y la carta de Café Hola Koda publicada. Entra directo al panel. |
| **Onboarding** | Cuenta Koda sin negocio. Cada vez que se elige vuelve a empezar en `/onboarding`: Intro, Datos (registra el negocio), Carta, Cómo nos conociste y Plan. |

Para cambiar de perfil, usa **Cerrar Sesión** en el menú de perfil. **Crea
una cuenta** en `/login` lleva a `/signup`, que registra una cuenta nueva en
el simulado y sigue directo a `/onboarding`.

Los perfiles solo existen en desarrollo, con el panel y Core en loopback y la
contraseña definida (`lib/koda-core/local-demo.ts`).

**Menu y Fidelity en local son independientes.** Cada producto levanta su
propio Core simulado: el de Fidelity (`koda-fidelity-core-mock`, puerto 3100)
y el de Menu (`koda-menu-core-mock`, puerto 3101). Una cuenta creada en uno
no existe en el otro. Que Fidelity reconozca una cuenta Koda creada en Menu
queda para las pruebas de integración con Core real.

### Remoto

El entorno desplegado es el panel en https://app.menu.holakoda.com y las
cartas públicas en https://menu.holakoda.com/m/<slug>, con Core real. Ahí se
validan la identidad compartida, los permisos y el reconocimiento de la
cuenta entre Menu y Fidelity. Las pruebas de seguridad las revisa Raúl
aparte.

### `pnpm dev`

Arranca Next.js en el puerto 3000 con la configuración de tus archivos
`.env*`. Sin `KODA_CORE_URL` ni almacenamiento, el panel usa los ejemplos en
memoria y enlaces autocontenidos. Para trabajar con datos persistentes y
perfiles, usa `pnpm local:dev`.

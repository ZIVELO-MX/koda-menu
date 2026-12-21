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
pnpm local:dev --core       # Koda Core compartido con Fidelity
pnpm local:dev --core-mock  # panel con el Koda Core simulado y los perfiles Demos
pnpm local:stop             # detiene el Core simulado y conserva sus datos
```

El panel abre en http://localhost:3001; Fidelity usa el 3000. `--port <n>`
cambia el puerto. El comando fija los orígenes del panel y de las cartas
públicas en ese puerto y guarda las publicaciones en `.local/store`, así que
no se pierden al recargar ni al reiniciar. Las cartas públicas abren en
`/m/<slug>` del mismo origen.

**Core compartido.** Primero arranca Fidelity con `pnpm local:dev --core`. Ese comando levanta Amplify en el puerto 3002, siembra las cuentas y arranca Core en el 3100. Después ejecuta `pnpm local:dev --core` en Menu (puerto 3001). Configura en ambos checkouts el mismo valor de contraseña demo. Menu admite `KODA_LOCAL_DEMO_PASSWORD` o `KODA_MENU_LOCAL_DEMO_PASSWORD`; Fidelity usa `FID_LOCAL_DEMO_PASSWORD`. Si Core está caído, Menu avisa y arranca su simulador en el puerto 3101.

Con el Core compartido, Demos incluye Negocio, Sellador, Onboarding y Alta nueva. Para probar un alta desde cero, abre **Demos → Alta nueva**. El Core compartido local usa las cuentas precargadas. Sellador consulta Café Hola Koda y la publicación requiere el rol administrador. Al elegir Onboarding, Core desactiva Menu y Menu elimina el registro de la carta de prueba de ese negocio.

**Eventos.** Con el perfil Negocio, el panel muestra el botón **Eventos**, como en Fidelity. **Cambiar la carta** publica otra versión del PDF de Café Hola Koda con la misma liga y el mismo QR, como si alguien actualizara la carta. **Restablecer la carta** vuelve a la carta de ejemplo. Solo existe en modo local y para el administrador de `demo-negocio`.

Sin `--core` ni `--core-mock`, Koda Core queda apagado: el panel muestra los negocios de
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
No valida identidades ni permisos reales: usa `--core` para probarlos con Amplify local.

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

**Con `--core-mock`, cada producto levanta su simulador:** el de Fidelity (`koda-fidelity-core-mock`, puerto 3100)
y el de Menu (`koda-menu-core-mock`, puerto 3101). Una cuenta creada en uno
no existe en el otro. Que Fidelity reconozca una cuenta Koda creada en Menu, y
al revés, queda pendiente y fuera de v0.1.0.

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

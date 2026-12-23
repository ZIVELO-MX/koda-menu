# Variables de control de Koda Menu v0.1.0

Inventario de las variables que lee Menu, con el formato del de Koda Fidelity.
Sale del código: cada una se lee con `process.env` en `app/`, `lib/`,
`proxy.ts` o `scripts/`. Ninguna es `NEXT_PUBLIC_*`: todas se leen en el
servidor en cada petición. En local basta reiniciar el servidor; en Amplify,
publica el entorno de nuevo (redeploy) para que el cómputo tome el valor.

## Controles de producto

| Variable | Qué controla | Valores | Por defecto | Aplicar un cambio |
| --- | --- | --- | --- | --- |
| `KODA_MENU_DIRECT_AUTH` | Con `true`, exige cuenta Koda aunque falte `KODA_CORE_URL` (sin Core, la entrada muestra que Menu no está disponible). | `true` / otro | se activa sola con `KODA_CORE_URL`, o en producción con `KODA_MENU_PANEL_ORIGIN` | Reiniciar; en Amplify, redeploy |
| `KODA_MENU_ONBOARDING` | Con `1`, el panel de ejemplo (sin Koda Core) abre en el onboarding. En desarrollo también se abre con `/?onboarding=1`. | `1` / otro | panel de ejemplo | Reiniciar; en Amplify, redeploy |

## Plataforma

| Variable | Qué controla | Valores | Por defecto | Aplicar un cambio |
| --- | --- | --- | --- | --- |
| `KODA_CORE_URL` | Origen HTTPS de Koda Core: sesión, cuenta, negocio y activación de Menu. En desarrollo admite Core o el simulador en loopback por HTTP (`pnpm local:dev --core`). | URL sin ruta | sin cuenta Koda: panel de ejemplo | Reiniciar; en Amplify, redeploy |
| `KODA_MENU_APP_TOKEN` | Clave con la que el servidor de Menu se identifica ante Core en las rutas de sesión y le informa la IP de la persona. Secreto: el mismo valor en Core y Menu, distinto del de Fidelity. Core cuenta los intentos y responde 429. | 32 bytes en base64url | ninguno: Core no recibe la IP | Redeploy |
| `KODA_MENU_PANEL_ORIGIN` | Origen del panel. Las peticiones de sesión solo se aceptan desde él y, en producción, la raíz solo sirve el panel en ese host. | URL HTTPS sin ruta; HTTP solo en loopback | ninguno | Redeploy |
| `KODA_MENU_ORIGIN` | Nombre anterior de `KODA_MENU_PANEL_ORIGIN`; se usa solo si esa falta. | URL | ninguno | Redeploy |
| `KODA_MENU_PUBLIC_ORIGIN` | Origen de las cartas públicas (`/m/<slug>`): enlace y QR del panel. Si es distinto del panel, ese host no sirve el panel. En desarrollo admite una IP de red privada para abrir la carta desde el celular. | URL HTTPS sin ruta | `https://menu.holakoda.com` para la carta de ejemplo | Redeploy |
| `KODA_MENU_S3_BUCKET` | Bucket S3 de publicaciones y archivos. Con él, se exige `KODA_MENU_CDN_ORIGIN`. | nombre | sin almacenamiento: enlaces autocontenidos | Redeploy |
| `KODA_MENU_CDN_ORIGIN` | Origen HTTPS de CloudFront que entrega los PDF y fotos del bucket. | URL HTTPS sin ruta | ninguno: con bucket y sin esta, la app falla | Redeploy |
| `KODA_MENU_LOCAL_STORE` | Solo en desarrollo: directorio absoluto donde se guardan las publicaciones en lugar de S3. `pnpm local:dev` usa `.local/store`. | ruta absoluta | sin almacenamiento | Reiniciar |

Las credenciales y la región de S3 las toma el SDK de AWS del entorno (rol del
cómputo en Amplify, perfil o variables `AWS_*` en local).

## Modo local

| Variable | Qué controla | Valores | Por defecto | Aplicar un cambio |
| --- | --- | --- | --- | --- |
| `KODA_LOCAL_DEMO_PASSWORD` | Contraseña de las cuentas demo de Core que usa **Demos**. Debe coincidir con la de Core y Fidelity. `scripts/local-dev.mjs` la pasa a la app como `KODA_MENU_LOCAL_DEMO_PASSWORD`. Puede ir en `.env.development.local`, fuera de git. | texto | `Koda1234!` | `pnpm local:dev` de nuevo |

`scripts/local-dev.mjs` fija por su cuenta `KODA_MENU_PANEL_ORIGIN`,
`KODA_MENU_PUBLIC_ORIGIN`, `KODA_MENU_LOCAL_STORE` y `KODA_CORE_URL`, y lee
`KODA_CORE_CHECKOUT` (por defecto `../koda-core`) y `KODA_CORE_PORT` (3100; solo para pruebas aisladas). El Core simulado lee además
`PORT` (3100), `KODA_LOCAL_DEMO_PASSWORD` y `STATE_FILE` (`/data/state.json`).

## Modo remoto

`pnpm remote:check` lee `KODA_MENU_PANEL_URL` (por defecto
`https://app.menu.holakoda.com`), `KODA_MENU_PUBLIC_URL` (por defecto
`https://menu.holakoda.com`), `KODA_MENU_PUBLIC_SLUG` (una carta publicada,
opcional) y `KODA_CORE_URL` (opcional). Solo comprueba que respondan.

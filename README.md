# Koda Menu

Prototipo local de Koda Menu para crear y publicar una carta PDF. El MVP sigue en desarrollo. Reutiliza componentes visuales de Koda Fidelity.

## Desarrollo local

Requiere Node.js 22.18 o posterior y pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre `http://localhost:3000` para ver el Panel con datos de ejemplo. En desarrollo, **Diseño → Visualización del PDF** permite comparar los modos Vertical, Horizontal y Libro con la misma carta. Abre `/?onboarding=1` para probar la carga desde cero. En **Anuncios** puedes activar y previsualizar un diálogo que se abre al visitar la carta publicada.

Sin almacenamiento configurado, la administración usa perfiles de prueba y enlaces autocontenidos cuya pausa se aplica en el mismo navegador. El inventario de ejemplo usa el contrato versionado de integración con Koda POS.

### Modo local

`pnpm local:dev` abre el panel en `http://localhost:3001` con datos que se conservan, y `pnpm local:dev --core` agrega Koda Core en el puerto 3100 (el que ya corre, el de `../koda-core` o el simulador) con los perfiles **Demos**: Negocio, Onboarding y Alta nueva. Los detalles están en [el entorno de desarrollo](docs/development-environment.md). `pnpm remote:check` comprueba que el despliegue responda. Las variables están en [variables de control](docs/variables-de-control.md).

### Despliegue

`amplify.jsonc` define la instalación y el build de Amplify Gen 3. Desde un checkout limpio de `main`, ejecuta `aws amplifygen3 deploy --app koda-menu -e preview`. Después de revisarlo, repite con `-e production`, con la aprobación de Benji. Al terminar, corre `pnpm remote:check`: revisa también que la carta de ejemplo cargue sus archivos desde `menu.holakoda.com`, que es la landing y los reenvía a Menu. Las variables se configuran en cada entorno de Amplify. El [despliegue automático al integrar](docs/koda-menu-sdd.md#pendiente-despliegue-automático-al-integrar) está pendiente.

## Publicación persistente

Para probar la persistencia en desarrollo, define `KODA_MENU_LOCAL_STORE` con una ruta absoluta a un directorio dedicado y ejecuta `pnpm dev`. La demo local conserva el registro publicado y los archivos al recargar. El QR apunta a la misma ruta `/m/m-…` al reemplazar el PDF. Abre esa ruta desde un perfil de navegador independiente para comprobar la pausa y la reactivación.

La plantilla [de almacenamiento](infra/menu-storage.yml) prepara un bucket privado y una distribución CloudFront con OAC. Para un entorno AWS, configura estos valores en el servidor:

| Variable | Valor |
| --- | --- |
| `KODA_CORE_URL` | Origen de la API de Core. |
| `KODA_MENU_APP_TOKEN` | Clave de Menu ante Core. Secreto, igual en los dos. |
| `KODA_MENU_PANEL_ORIGIN` | Origen del panel, `https://app.menu.holakoda.com`. En Core, usar el mismo valor en `KODA_MENU_ORIGIN`. En Menu, la variable anterior `KODA_MENU_ORIGIN` sigue disponible para el panel. |
| `KODA_MENU_PUBLIC_ORIGIN` | Origen de los enlaces y QR públicos, `https://menu.holakoda.com`. Debe coincidir con `MenuOrigin` de la plantilla. |
| `PanelOrigin` (parámetro de la plantilla) | Origen del panel que carga archivos de CloudFront. Debe coincidir con `KODA_MENU_PANEL_ORIGIN`. |
| `KODA_MENU_S3_BUCKET` | Salida `BucketName` de la plantilla. |
| `KODA_MENU_CDN_ORIGIN` | Salida `CloudFrontOrigin` de la plantilla. |
| `AWS_REGION` | Región del bucket. El proceso usa credenciales del rol de ejecución con la política `RuntimePolicyArn`. |

El bucket separa `publications/` de `media/`. El servidor consulta y actualiza los registros de publicación. CloudFront tiene acceso únicamente a los archivos en `media/`. La pausa retira la carta de la ruta del QR al volver a abrirla. Una URL directa de un archivo que ya se entregó por CloudFront conserva su caché. La siguiente prueba necesita un entorno AWS configurado y debe comprobar OAC, CORS y respuestas 206. La carga al servidor admite un cuerpo JSON de hasta 22 MiB. Antes de desplegar, confirma el límite de entrada del hosting o prepara carga directa a S3 si fuera menor.

## Carta pública de ejemplo

Abre [Café Hola Koda](http://localhost:3000/m/cafe-hola-koda) con el servidor local en marcha. Para generar enlaces y QR locales desde el panel, inicia con `KODA_MENU_PUBLIC_ORIGIN=http://localhost:3000`. Los QR de producción usan [la URL pública de Café Hola Koda](https://menu.holakoda.com/m/cafe-hola-koda). La demo incluye un solo anuncio y cuatro hojas numeradas para mostrar el redondeo, el patrón y el espacio entre páginas.

- [SDD](docs/koda-menu-sdd.md)
- Contrato de inventario en `lib/koda-menu/import.ts`

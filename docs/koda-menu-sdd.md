# Koda Menu · SDD del MVP

**Estado: prototipo funcional con datos de prueba (mock). El MVP sigue en desarrollo.**

El MVP gratuito permite que un negocio publique su carta PDF con su identidad y la comparta mediante un enlace y un QR permanentes. El plan gratuito permite activar Menu para un establecimiento por cuenta y publicar un PDF activo en ese establecimiento. Las visitas quedan sujetas a capacidad global y uso razonable, sin cuota comercial por establecimiento.

## Experiencia de lanzamiento

- **Onboarding.** Con el perfil del establecimiento resuelto, la acción principal es «Subir PDF». El negocio valida y previsualiza el archivo, publica la carta, copia el enlace y descarga la pieza del QR en PNG, SVG o PDF. Puede reemplazar el archivo conservando el enlace y despublicarlo temporalmente. La v0.1.0 admite únicamente cartas PDF. La creación de cartas en Koda, el editor de platillos y las importaciones por CSV o POS quedan fuera del lanzamiento.
- **Personalización.** Probar nombre, logotipo opcional y color básico. La vista previa muestra la identidad, el modo de lectura y el anuncio configurado. La carta pública muestra al pie el icono naranja de Koda y el texto «Publicado con Koda Menú» en una línea compacta con fondo transparente. La v0.1.0 incluye el carrusel opcional de portada, editable en **Menú → Diseño → Carrusel de portada**. El texto de bienvenida sigue disponible en la portada.
- **Anuncios.** Un pop-up opcional del establecimiento, con imagen o texto y enlace HTTPS opcional. En Operación → Anuncios se puede filtrar por Todos, Activos e Inactivos. La creación y edición se realizan desde un panel lateral. El dueño puede previsualizarlo, reemplazarlo y desactivarlo. El plan gratuito admite un solo anuncio activo por establecimiento. La carta evalúa la vigencia al abrirse. El inicio y el fin son inclusivos en la zona horaria de Ciudad de México y cada fecha omitida deja abierto ese extremo. Si el anuncio está activo, vigente y habilitado por el interruptor global del menú, se muestra como máximo una vez por campaña y sesión, cuando la primera página de la carta ya es visible. El diálogo entra con una animación que respeta la preferencia de movimiento reducido, ofrece un cierre independiente y centra «Ver carta». Los pilotos pueden explorar excepciones temporales por establecimiento y mostrar como máximo un pop-up por visita. La rotación, la biblioteca y la programación avanzada quedan pendientes de validación.
- **Aviso al cargar un Logo.** Tras una carga exitosa, mostrar el aviso si es la primera carga del negocio o si el ancho y el alto originales difieren. Se aplica a SVG, JPG, PNG y WebP, en el alta, Marca, diseño de portada y ambos espacios del editor QR. Los SVG se preparan como WebP para su uso en la carta. Elegir un ícono, reutilizar el Logo existente del negocio y cancelar o fallar una carga no activan el aviso. Una nueva carga rectangular sí lo activa, aunque el negocio ya haya cargado otros Logos.
- **Presentación.** Se reutiliza el diálogo de anuncios, con el GIF de Logo e Isologo provisionales y un consejo para usar una versión cuadrada o el símbolo de la marca. El QR del GIF es un ejemplo válido para cualquier superficie, incluida la tarjeta de fidelidad. El archivo cargado queda seleccionado. «Entendido» cierra el aviso y la preferencia de movimiento reducido oculta el GIF.
- **Estado compartido.** Koda Core conserva `hasUploadedLogo` por negocio. Registra la primera carga explícita antes de decidir si corresponde el aviso de bienvenida. Los negocios que ya tienen un Logo se consideran registrados, y la marca se conserva al quitarlo. Durante el alta se registra el indicador al crear el negocio. Fidelity usa el mismo contrato en Alta, Marca y ambos espacios del QR. Si Core está indisponible, Menu recuerda la primera carga en ese navegador y sigue mostrando el consejo al cargar un rectángulo.
- **Aviso al cargar la carta.** Tras cargar un PDF válido, se muestra en la primera carga del negocio y cada vez que más de un tercio del texto mediría menos de 8 px en un celular de 375 px. Usa el mismo diálogo que el aviso del Logo, con un GIF propio y la marca Koda. Aparece en el alta y en **Menú → Contenido**, al subir o reemplazar. La carta queda cargada y no se bloquea la publicación. Mientras la letra sea pequeña, junto al nombre del PDF hay un ícono de advertencia, en **Panel** y en **Contenido**, que vuelve a abrir el aviso. Si ya hay una carta, no cuenta como primera carga. Ese dato se guarda en el navegador, no en Koda Core, así que el consejo de bienvenida puede repetirse en otro dispositivo si el negocio aún no publica. En una carta escaneada no se puede medir la letra.
- **Acciones futuras para anuncios.** Permitir al negocio configurar el botón principal del pop-up en lugar de «Ver carta», por ejemplo «Agendar evento» con un enlace de calendario o «Reservar» con un enlace de reserva. Previsualizar la acción en el editor y conservar el cierre independiente para seguir consultando la carta.
- **Pro futuro.** Se desbloquearía con una suscripción activa de Fidelity para el mismo establecimiento. Quedan por definir los niveles elegibles y sus derechos. El QR y una carta principal seguirían disponibles bajo Free.

## Perfil de empresa y compatibilidad con Fidelity

El [plan previo al SSD de Koda Core](https://zivelo-thread.vercel.app/) plantea compartir sesión, perfil de negocio y marca entre Fidelity y Menu. Para el MVP, el perfil local debe seguir la forma del modelo de Fidelity. La sesión compartida y la migración a Core quedan como integración posterior.

| Campo de Fidelity | Uso en Menu |
| --- | --- |
| `Business.id` · cadena | Identificador estable del establecimiento. La demo usa un ID local estable. El slug es parte de la URL pública. |
| `Business.name` · cadena | Nombre del establecimiento que se reutiliza en el onboarding y la carta pública. |
| `Business.brandColor` · cadena hexadecimal `#RRGGBB` | Valor compartido para la opción **Color de marca**. |
| `Business.logoUrl` · cadena o nulo | Logotipo opcional del establecimiento. |
| `iconName`, `website`, `instagram` · cadenas o nulo | Campos que Fidelity expone en su contexto de onboarding. Su uso en la carta queda pendiente de alcance. |

El borrador actual usa `accent` para el color de la carta. Si la carta sigue **Color de marca**, un cambio del valor compartido se aplica al borrador y llega al QR al publicar una nueva revisión. Un color personalizado conserva su propio valor. El PDF, el modo de vista, el anuncio y el slug pertenecen al dominio Menu.

### Reutilización del negocio con Koda Core

**Alcance futuro.** El piloto conserva la operación asistida y la carta pública por QR. El alta con cuenta Koda se incorpora después de validar la integración.

- **Identidad Koda** valida la sesión. **Negocios y acceso**, en Core, administra el perfil compartido y valida la membresía y el permiso para usar o activar cada producto. **Menu y Fidelity** consultan ese perfil y cada uno decide cómo continuar su propio onboarding.
- En el primer acceso a Menu, el usuario crea su cuenta si es nuevo o confirma la existente con **Continuar con mi cuenta Koda**. Si ya tiene un negocio autorizado con perfil completo, omite el formulario del negocio y llega a **Subir PDF**. La misma regla aplica al abrir Fidelity con un negocio registrado desde Menu.
- Cada cuenta de Koda Menu está asociada a un solo negocio, como administrador o invitado. Si Core devuelve más de una membresía, se solicita corregir la vinculación. Si falta un dato obligatorio, se pide solo ese dato. Si se confirma que la cuenta no tiene un negocio asociado, sigue el alta habitual. El nombre identifica al negocio en el alta. El color y el logotipo existentes se reutilizan cuando están disponibles.
- Si la sesión venció, se solicita iniciar sesión. Si falla la comprobación de acceso o la vinculación del negocio, se detiene el alta y se muestra «No pudimos completar el alta en Koda Menu. Contacta a soporte@zivelo.dev».

**Escenarios para el POC.** Probar Fidelity → Menu y Menu → Fidelity con un perfil completo, una sesión vencida, una cuenta sin permiso y dos negocios aislados. Comprobar que se reutiliza el mismo ID de negocio, que el alta no genera duplicados y que el QR conserva la versión publicada hasta la siguiente publicación.

**Koda Core en local y en remoto.** En local, `pnpm local:dev --core` usa Koda Core en el puerto 3100: el que ya corre, el que arranca desde `../koda-core` o un simulador con el mismo contrato, con los perfiles Negocio, Onboarding y Alta nueva ([entorno de desarrollo](development-environment.md)). Menu y Fidelity comparten ese Core y sus cuentas demo. Que Fidelity reconozca una cuenta creada en Menu, y al revés, queda pendiente y fuera de v0.1.0.

**Onboarding con cuenta Koda.** Vive en `/onboarding`, como en Fidelity. El panel en `/` redirige ahí al administrador cuya cuenta no tiene negocio o cuyo negocio aún no tiene Menu activo. Los pasos son Intro, Datos («Tu negocio»: tu nombre, nombre del negocio, categoría e ícono o logo opcional), Carta, Cómo nos conociste y Plan. Si la cuenta ya tiene un negocio, Datos solo lo muestra. El PDF subido pasa al panel por IndexedDB del navegador y abre en el editor como borrador. Core acepta el Logo preparado en WebP durante el alta. **Pendiente:** persistir `ownerName` en Core.

**Verificación de correo.** Es opcional en producción. Configuración → Tus datos muestra el correo recortado con el chip **Verificado** o el botón **Verificar correo**; Core envía el enlace (`POST /v1/session/verification-email`). El Core simulado da por confirmada cada cuenta nueva y deja Negocio sin verificar para probar el botón. Con Core real, la regla sale de la configuración de identidad que comparte con Fidelity: en Fidelity 1.3.0 el entorno `production` no pide confirmar el correo y los demás sí.

Fuente de campos: `prisma/schema.prisma` y `app/api/onboarding/route.ts` de Koda Fidelity. El mapeo de identificadores existentes se valida en el POC.

### Paridad de la integración con Koda Core entre Fidelity y Menu

Revisión del 22 de diciembre de 2026 sobre Fidelity `1.3.0` (`561a9f9`, más el PR #221 de Fidelity) y Menu `main` (`1c99efc`). Las dos apps deben comportarse igual frente a Core, salvo en las funciones que solo existen en una. Las dos siguen el contrato v1 de Auth de Core (`docs/auth-contract.md` en `koda-core`) y llaman a Core desde su servidor. La cookie de sesión de Core se guarda en el host de cada producto.

**Iguales**

| Función | Comportamiento común |
|---|---|
| Inicio de sesión | `POST /v1/session/login`. 401 se muestra como credenciales inválidas y 429 como reintento. |
| Registro | `POST /v1/session/signup`. Core responde 202 exista o no la cuenta, y la pantalla es la misma en ambos casos. Si la cuenta ya existía, Core envía por correo cómo entrar. La app no inicia sesión por su cuenta. La verificación por correo solo se envía al registrarse si el directorio la exige. |
| Recuperación | `POST /v1/session/password-reset/request` con la URL de regreso propia, y luego `POST /v1/session/password-reset`. |
| Cookie de sesión | Se reenvía cada `Set-Cookie` de Core al host del producto, con `HttpOnly`. |
| Usuario actual | Se lee de `GET /v1/me` con la cookie, sin caché. |
| Alta del negocio | `POST /v1/businesses`. La app usa el ID de Core, y al reintentar Core devuelve el mismo negocio. |
| Activación del producto | `PUT /v1/businesses/{id}/products/{fidelity\|menu}` durante el alta. En Fidelity entra con su PR #221. |
| Modo local | Las dos apps comparten Core en el 3100, con el mismo simulador de respaldo, las mismas cuentas demo y el mismo reinicio de Onboarding y Alta nueva. |

**Casi iguales**

| Función | Fidelity | Menu |
|---|---|---|
| Cierre de sesión | Borra la cookie local aunque Core no responda. | Solo la borra con la respuesta de Core: si Core está caído, la cookie queda. |
| Lanzador local | Usa Core siempre; `--core-mock` fuerza el simulador. | Requiere `--core`; sin la bandera abre el panel con los ejemplos. |
| Core no disponible | Trata la sesión como inexistente y manda al login. | Muestra «Koda Menu no está disponible». |
| Límites de intentos | Tiene límites propios por correo e IP, además de los de Core. | Usa solo el 429 de Core. |
| Orígenes del simulador | Acepta también los orígenes configurados en `KODA_FIDELITY_ORIGIN` y `KODA_MENU_ORIGIN`. | Acepta solo orígenes de loopback. |

**Discrepancias abiertas**

| Función | Fidelity | Menu |
|---|---|---|
| Perfil del negocio | Guarda su propia copia en su base. Solo lee Core al conectar desde `/onboarding/koda`, y los cambios posteriores no se propagan. | Lee nombre, logo y color de `GET /v1/businesses/{id}` en cada entrada. |
| Acceso | Decide con los roles y negocios de su base. | Decide con el rol y los productos que devuelve `GET /v1/me`. Exige un solo negocio y deja al invitado en espera si Menu no está activo. |
| Datos del alta | Envía `name`, `category` e `iconName`. | Envía también `ownerName` y `logo`. Core real aún no confirma que los acepte. |

**No aplica a las dos**

- Cierre de cuenta, que borra la identidad en Core (`DELETE /v1/internal/users/{id}`): solo existe en Fidelity.
- Tipo de cuenta Negocio o Cliente, y los perfiles Sellador y Cliente: solo existen en Fidelity.
- Carta en PDF y su publicación: solo existen en Menu.

**Pendiente.** Hay que decidir si Fidelity toma de Core el perfil del negocio y el acceso, igual que Menu, antes del corte a producción. En Menu falta borrar la cookie local cuando Core no responde.

## Botón principal

Usar la variante `default` del componente compartido `Button` para acciones principales como **Publicar carta**, **Nuevo anuncio**, **Guardar cambios** y **Ver carta**. El fondo usa el naranja Koda original del tema (`#FF6B35` en el panel claro) y el texto y los iconos son blancos. Al pasar el cursor, el fondo conserva el mismo color al 90 % de opacidad. La variante conserva un anillo de foco visible y reduce su opacidad cuando está deshabilitada. Usar variantes de contorno, secundarias o de enlace para las acciones complementarias.

## Entrada al panel

En el dominio del panel, `/` envía a `/login` cuando Core confirma que la sesión está ausente o vencida. Desde `/signup` se puede registrar una cuenta en el mismo proveedor que usa Fidelity. Después de iniciar sesión, quien todavía no tiene negocio puede crearlo en Core. Si la cuenta ya tiene uno, se reutiliza. Al iniciar sesión en Fidelity con la misma cuenta, Fidelity vincula su registro local al mismo ID de negocio en Core.

El Panel abre directamente para el negocio vinculado cuando ya activó Menu. Si aún no lo activó, el administrador pasa por el onboarding de pantalla completa: confirma el negocio, carga el PDF junto a la carta de ejemplo, responde de forma opcional cómo conoció Menu y continúa con Menu Gratis. La activación se realiza al confirmar el plan gratis, sin cobros ni datos de pago. La respuesta opcional queda en el navegador. El PDF recién cargado se abre como borrador en Diseño. El menú de cuenta del panel permite cerrar sesión.

## Estado de la demo local

Con `pnpm dev`, `/` abre el Panel de ejemplo. **Demos** incluye Café Hola Koda y Casa Maguey. Cada negocio tiene su propio perfil y su propia carta PDF. En desarrollo, `/?onboarding=1` permite probar la configuración inicial desde cero.

| Área | Implementado en la demo |
| --- | --- |
| Panel | Resumen de la carta, anuncio activo, estado de publicación y accesos a vista previa, edición y copia del enlace. La demo local muestra un ejemplo de aperturas de la carta. |
| Contenido | Miniatura de la primera página, nombre, peso, número de páginas y fecha de actualización. Carga por archivo o arrastre. Reemplazo, descarga y eliminación desde el menú contextual. |
| Diseño | Visualización del PDF y configuración modular de portada, con vista previa en móvil o escritorio. Los cambios de portada se guardan en el borrador antes de publicar. |
| Configuración | «Mostrar anuncios» comparte estado con el Panel y Contenido. Al apagar el interruptor se oculta el anuncio de la carta. La configuración de cada anuncio se conserva. |
| Anuncios | Lista con filtros Todos, Activos e Inactivos, miniaturas, vigencia y acciones por fila. Alta y edición mediante panel lateral con imagen, texto, precios opcionales, enlace HTTPS y fechas. Café Hola Koda incluye un anuncio de ejemplo. Todos, Activos e Inactivos comparten el mismo estado vacío de shadcn **Empty**. En Casa Maguey, las tres pestañas invitan a crear el primer anuncio desde **Nuevo anuncio**. Si el negocio tiene anuncios y un filtro no devuelve resultados, se sugiere cambiar el filtro. |
| Código QR | Sección de Operación con formatos impresos, vista previa, fondo, orden, identidad y exportación. Los ajustes de la pieza son temporales. |
| Publicación | Vista previa del borrador y de la revisión publicada. Enlace autocontenido con acciones para abrir y copiar. La pausa y la reactivación se prueban en el mismo navegador. |
| Perfil | Nombre, logotipo, color e ID de negocio con la estructura de Fidelity. Los datos del negocio y los cambios de la administración viven en memoria. |

### Configuración de portada

- **Texto, color y carrusel.** Cada módulo tiene un interruptor. Al desactivarlo, se ocultan sus controles y su contenido en la carta, y el borrador conserva los datos. El selector de color muestra primero el color de marca cuando existe. Sin acento se usa el estilo neutro. El carrusel admite hasta cinco imágenes JPG, PNG o WebP y permite reemplazarlas, eliminarlas y reordenarlas. En la carta, el carrusel muestra la primera imagen y permite navegar con flechas o gestos táctiles cuando hay más de una.
- **Logo o icono.** Un único módulo permite alternar entre ambos mediante pestañas animadas. El logo admite forma cuadrada, cuadrada con esquinas redondeadas o circular y tiene un área para cargar, reemplazar o eliminar la imagen. El icono se elige en la cuadrícula con búsqueda y admite forma cuadrada, cuadrada con esquinas redondeadas o circular. Cada opción conserva su configuración al alternar. El módulo se comparte con el generador de QR.
- **Fondo.** Es un módulo independiente que repite el logo o icono elegido detrás del PDF, visible en los márgenes y entre las páginas. En la carta pública se extiende también al fondo exterior que rodea el visor. El encabezado queda limpio. Al activar el fondo aparece una muestra panorámica del patrón. El patrón puede mantenerse aunque se oculte el identificador junto al nombre.
- **Vista previa y guardado.** Diseño usa el mismo encabezado que la carta pública y refleja los cambios en vivo. Se puede alternar entre móvil y escritorio. En escritorio, la vista previa queda fija al recorrer los controles. **Guardar cambios** aplica la portada al borrador local y **Publicación** actualiza la revisión compartible. Los perfiles mock existentes conservan su configuración y un nuevo borrador de onboarding comienza con los módulos desactivados.

El nombre del establecimiento en el encabezado de la carta PDF puede ocupar varias líneas. El interlineado deja espacio para las letras que bajan de la línea base, como la «g». En móvil y escritorio, el pie de la carta pública centra el sello de Koda al final del contenido. El contenedor termina sin borde inferior ni sombra y el sello se muestra sin franja divisoria.

### Acceso a la carta desde el encabezado

El enlace **Abrir carta de ejemplo** de la pestaña **Publicación** muestra el icono de enlace externo e indica «Abre en otra pestaña» a lectores de pantalla, igual que el acceso del encabezado.

Este botón es provisional en la demo con datos mock. Su texto, ubicación y permanencia en el MVP quedan pendientes de revisión.

| Estado | Texto | Comportamiento |
| --- | --- | --- |
| PDF cargado, sin publicación | Abrir carta de ejemplo | Abre la carta pública de ejemplo del negocio en otra pestaña. |
| Sin PDF cargado ni publicación | Abrir carta de ejemplo | Desactivado. |
| Publicación activa con enlace | Abrir carta publicada | Abre la última revisión publicada en otra pestaña. |
| Publicación pausada o revisión sin enlace compartible | Abrir carta publicada | Desactivado. |

## Código QR

**Operación → Código QR** permite seleccionar un formato, personalizar la composición y exportar la pieza seleccionada. El [SDD del generador de QR](koda-menu-qr-sdd.md) documenta los componentes compartidos, los formatos, las variables, la accesibilidad, los límites de impresión y el contrato para trasladar la sección a Fidelity.

## Vistas PDF

El tamaño de la carta controla el ancho del visor como porcentaje del espacio disponible. Su valor predeterminado es 100 %. Los cambios se muestran en la vista previa y se guardan con la revisión publicada. La descarga del archivo está disponible en el menú de acciones de **Contenido**.

| Formato | Ajustes disponibles | Comportamiento |
| --- | --- | --- |
| Vertical | Tamaño 60–100 %, separación 0–48 px y redondeo 0–24 px. | Apila las páginas y las carga conforme se acercan al área visible. |
| Horizontal | Tamaño 60–100 %, separación 0–48 px y redondeo 0–24 px. | Muestra una página por posición con deslizamiento lateral, número de página, botones opcionales y navegación por teclado. |
| Libro | Tamaño 60–100 %, sujeto al ancho máximo del visor de libro. | Prepara las páginas antes de abrir el libro y las muestra con vuelta de página y botones opcionales. |

**Botones de página** se activa o desactiva en **Menú → Diseño → Configuración de portada** para Horizontal y Libro, y se ve en la vista previa. Se aplica con **Guardar cambios**, como el resto de la portada. Está activado de forma predeterminada. Al desactivarlo, el número de página sigue visible. Si el libro no puede mostrar la animación, los botones aparecen de todos modos porque son la única forma de avanzar.

## Dominios y rutas de Menu

| URL | Qué sirve |
| --- | --- |
| `https://app.menu.holakoda.com/` | Panel con sesión para subir el PDF, editar la portada, configurar anuncios, publicar, pausar y descargar el QR. |
| `https://menu.holakoda.com/` | Landing pública con el botón **Ver menú de prueba**. |
| `https://menu.holakoda.com/m/{slug}` | Visor sin sesión. Consulta por slug la disponibilidad y la revisión vigente de la carta. |

El código de Menu admite un despliegue de Next.js para los dos hosts. La raíz sirve el panel en el host de administración. La landing vive en un despliegue aparte y las cartas se sirven por sus rutas públicas. El visor consulta el registro existente en cada visita, con su revisión activa y su disponibilidad. El identificador interno `m-…` sigue derivándose del ID de Core. Las ligas con nombre resuelven al mismo registro y las rutas anteriores siguen abriendo la carta. El enlace y el QR del panel usan `KODA_MENU_PUBLIC_ORIGIN`. La ruta anterior `/menu/{slug}` se retiró en v0.1.0: todas las cartas abren en `/m/{slug}`. Sin almacenamiento, `/m/{slug}#v1.…` abre los enlaces autocontenidos. Si se cambia el front door, conservar la ruta y el host de cualquier URL ya compartida.

La carta de referencia es [Café Hola Koda](https://menu.holakoda.com/m/cafe-hola-koda). La demo empacada muestra un encabezado con una mano saludando, fotos de café y pan, fondo de patrón con el ícono, naranja Koda `#FF6B35`, hojas redondeadas de 20 px y separación de 24 px. El PDF de 147 KiB contiene cuatro hojas numeradas: Café, Panadería, Dale estilo a tu carta y Publica tu primera carta. El anuncio de americano con concha se muestra una vez por sesión.

### URL pública con el nombre del negocio

En **Publicación**, se propone una dirección editable a partir del nombre del negocio. Por ejemplo, «Café Hola Koda» se convierte en `cafe-hola-koda` y se muestra como `menu.holakoda.com/m/cafe-hola-koda`. Normalizar el nombre a minúsculas, sin acentos y con guiones. El administrador puede confirmar esa dirección si está disponible o editarla antes de publicar.

Si la dirección pertenece a otro negocio o está reservada, mostrar junto al campo «Esta liga ya está ocupada. Cambia el nombre para continuar». El administrador elige y escribe la alternativa manualmente. El sistema conserva lo que escribió y vuelve a comprobar disponibilidad al confirmar. La reserva debe ser única en el servidor, incluso cuando dos negocios confirman al mismo tiempo. La ruta de ejemplo `cafe-hola-koda` ya existe y debe quedar reservada para Café Hola Koda.

El nombre público se vincula al ID interno del negocio. Reemplazar el PDF, editar el nombre que aparece en la carta o pausar y reactivar conserva la liga reservada. El panel y las exportaciones de QR usan la URL pública confirmada.

Durante el piloto sin clientes reales se permite retirar las rutas anteriores que se hayan usado exclusivamente para pruebas. Un QR ya impreso conserva su destino original y puede dejar de abrir la carta si se retira esa ruta. Al cambiarla, se vuelve a generar el QR y se sustituyen las piezas de prueba. Antes de retirar una ruta, identificar si pertenece a una demo compartida o a un negocio real y conservarla en esos casos.

### Orígenes y distribución

- **Panel**. En Menu, configurar `KODA_MENU_PANEL_ORIGIN=https://app.menu.holakoda.com` y `KODA_CORE_URL` con el origen HTTPS de Core. En Core, configurar `KODA_MENU_ORIGIN=https://app.menu.holakoda.com`. El panel utiliza ese origen para la sesión y las escrituras. Las cookies de administración deben pertenecer al host del panel. No usar un dominio de cookie compartido con el sitio público. La opción anterior `KODA_MENU_ORIGIN` en Menu se conserva como alternativa para configuraciones del panel existentes.
- **Sitio público**. En Menu, configurar `KODA_MENU_PUBLIC_ORIGIN=https://menu.holakoda.com`. El proxy de entrada debe conservar el host público o el del panel, según corresponda. La aplicación toma la decisión de la raíz con el encabezado `Host`. Los hosts de origen del hosting deben aceptar los nombres de dominio que el proxy envía.
- **Landing y visor separados**. En el proxy de `menu.holakoda.com`, enviar `/m/*` al visor. Dar también al visor `/api/koda-menu/assets/*`, `/koda-menu/*`, `/_next/static/*` y `/_next/image` para servir sus redirecciones de medios, PDF de ejemplo, imágenes, CSS, fuentes y el worker de PDF.js. Reenviar `/koda-menu/*` completo y no archivo por archivo: con reglas por nombre, cada imagen nueva de la carta de ejemplo da 404 en el dominio público. `pnpm remote:check` lo comprueba. Enviar `/koda-landing/*` y las demás rutas de navegación a la landing. Si la landing usa su propio build de Next.js, servir sus estáticos con `assetPrefix` en un origen de recursos propio y asignarle un prefijo distinto si usa optimización de imágenes. Así el `/_next/static/*` público del visor sigue resolviendo al build correcto. Las API de sesión y escritura permanecen en el panel. [Comportamientos por ruta en CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistValuesCacheBehavior.html)
- **Caché y archivos**. En las rutas de carta y en las redirecciones de recursos, respetar `no-store` y usar TTL mínimo cero. El visor de cartas debe recibir los encabezados y parámetros de navegación que espera Next.js. El CDN de medios es independiente del proxy de navegación. Configurar `KODA_MENU_S3_BUCKET`, `KODA_MENU_CDN_ORIGIN` y región en los runtimes que leen o escriben publicaciones. Configurar `MenuOrigin=https://menu.holakoda.com` y `PanelOrigin=https://app.menu.holakoda.com` en la plantilla para que las vistas pública y de administración puedan cargar los archivos desde CloudFront. Dar al visor permisos de lectura sobre registros y al panel los permisos de lectura y escritura. Permitir `GET`, `HEAD` y `OPTIONS`, y exponer los encabezados de rango definidos en la plantilla. Mantener la caché larga para objetos inmutables bajo `media/`. [Políticas de encabezados de CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/understanding-response-headers-policies.html)

### Validación del enrutamiento

En local se probó el panel en `http://127.0.0.1:3221` con Core simulado y almacén persistente en disco. Una sesión de Chromium independiente, con viewport móvil de 390 × 844, abrió la landing y el visor en `http://localhost:3221` sin sesión. Se abrió la demo desde el botón, se decodificó el QR de la landing y se verificaron el anuncio, el encabezado y el visor PDF. La sesión administrativa cargó una foto, publicó un PDF y descargó el QR. Luego cambió el PDF, el nombre y el anuncio y descargó otro PNG. Los dos QR se decodificaron a `http://localhost:3221/m/m-770b66bee8d9cb500b70900615af4007`. El navegador anónimo abrió esa URL y vio la nueva revisión, la pausa y la reactivación. Se comprobó la ruta antigua en ambos hosts, incluidos la revisión activa y el estado pausado. También se verificaron el 404 de una carta inexistente y del panel en el host público, una respuesta de rango 206, el rechazo de escrituras anónimas y de otro negocio, el rechazo de PDF corrupto y el conflicto de revisión desactualizada.

La compilación de producción y TypeScript pasaron. Con el build ejecutado localmente y los orígenes finales configurados, se verificó que el CTA y el QR de la demo codifican `https://menu.holakoda.com/m/cafe-hola-koda`. Se abrió también un enlace autocontenido anterior con fragmento. La plantilla actualizada pasó `cfn-lint`.

Pendiente en el entorno real. Configurar DNS, certificados y enrutamiento de ambos dominios. Comprobar la sesión y la cookie contra Core real, el almacenamiento y permisos en AWS, el worker de PDF.js, CORS y rangos 206 por CloudFront, el comportamiento de su caché durante pausa y reactivación, y las rutas antiguas en los hosts donde hayan circulado. Abrir el CTA y escanear el QR en dispositivos físicos antes de promover la versión.

## Publicación de PDFs para el lanzamiento

La demo acepta PDFs de hasta 10 MiB y 40 páginas, pero el enlace autocontenido admite hasta 256 000 bytes de JSON antes de comprimir. El borrador vive en memoria. Para el piloto, un PDF empacado con la app permite probar el visor y medir transferencia. Las cartas de negocio usan el almacén persistente cuando está configurado.

El flujo persistente guarda el PDF y las fotos como objetos inmutables en **S3 privado**, y entrega esos objetos desde CloudFront. El QR apunta a una página estable derivada del ID del negocio. El servidor valida los archivos antes de escribirlos y actualiza el registro de publicación mediante una escritura condicional. Si falla la carga, la validación o el cambio de registro, la carta anterior sigue visible. La pausa se lee en el servidor cada vez que se abre la página del QR. Los archivos ya entregados por CloudFront conservan sus URLs y su caché. Queda pendiente la limpieza de objetos huérfanos y de revisiones antiguas. [Plantilla de almacenamiento](../infra/menu-storage.yml) · [Configuración local y de AWS](../README.md#publicación-persistente)

En local, con Core simulado y un almacén en disco, se inició sesión, se publicó una carta con foto y se reemplazó el PDF. Se decodificaron los PNG del QR antes y después y ambos apuntaban a la misma URL. Una sesión móvil independiente cargó la nueva revisión, vio la carta pausada y pudo abrirla al reactivarla. También se verificaron una respuesta de rango 206, el rechazo de PDF corrupto sin perder la carta activa, el rechazo de solicitudes anónimas y de otro negocio y el conflicto al escribir con una revisión desactualizada. El PDF de reemplazo y la foto siguieron disponibles después de reiniciar Next.js con el mismo almacén. En una prueba separada, el SDK usó un endpoint S3 simulado y se verificaron cargas de PDF y foto, escrituras condicionales del registro y la redirección al origen CDN configurado. La plantilla pasa `cfn-lint`.

Probar PDF.js con caché larga para archivos de revisión inmutables y revalidación de la referencia pública. Verificar CORS, solicitudes de rango y respuestas 206. Medir la primera página legible, bytes, solicitudes y memoria con cartas de texto, fotos y escaneos en Android, iPhone y conexiones móviles. Fijar después máximos de peso, páginas y complejidad, aplicados también en servidor. La vista vertical es el punto de partida propuesto. El visor nativo puede servir de respaldo y la conversión a imágenes se evalúa si PDF.js no cumple los objetivos móviles.

Verificar las cuotas y costos en la cuenta de Zivelo. Amplify Gen 3 Basic publica 100 GB de transferencia y 1 millón de solicitudes para su CDN, con pausa al agotar el cupo. La distribución independiente de archivos tiene su propio consumo y S3 puede generar cargos. La división de backends entre Fidelity y Core es una hipótesis por validar. [Amplify Gen 3](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html) · [CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) · [S3](https://aws.amazon.com/s3/pricing/)

### CloudFront en pago por uso

La cuota gratuita mensual compartida es de **1 TB de salida y 10 millones de solicitudes HTTP(S)**. Con 5 MB entregados por visita, la transferencia equivale a **unas 200 000 visitas al mes** si toda la cuota está disponible. El cargo comienza cuando se supera cualquiera de las dos cuotas. Medir bytes y solicitudes por visita, incluidas las solicitudes de rango, y descontar el consumo de otras distribuciones que compartan la cuota. [Cuotas de CloudFront](https://aws.amazon.com/cloudfront/faqs/)

Para entregas desde nodos de México, Estados Unidos y Canadá, el primer tramo de transferencia facturable cuesta **USD 0.085/GB (MXN $1.70/GB)**. El excedente HTTPS cuesta **USD 0.01 por 10 000 solicitudes (MXN $0.20)**. Al tipo de cambio de referencia de MXN $20/USD, **250 000 visitas** de 5 MB equivalen a aproximadamente **250 GB de excedente y MXN $425** antes de impuestos, suponiendo que las solicitudes siguen dentro de la cuota. Los ejemplos usan unidades decimales redondeadas. El costo corresponde a CloudFront. [Tarifas de pago por uso](https://aws.amazon.com/cloudfront/pricing/pay-as-you-go/)

### Validación local para v0.1.0

- Probar en onboarding y Contenido la carga y el reemplazo con una carta válida. Confirmar la miniatura, el número de páginas y la vista previa vertical, horizontal y libro.
- Rechazar archivos sin firma PDF, de más de 10 MiB, con más de 40 páginas, protegidos con contraseña o con páginas que PDF.js no puede interpretar. Una carga rechazada conserva el PDF anterior.
- Probar un PDF de exactamente 40 páginas, uno de 41 y ambos lados del límite de tamaño. Comprobar que un PDF aceptado para vista previa que exceda el límite del enlace autocontenido se pueda consultar en la sesión.
- Probar el carrusel de portada con varias fotos y verificar navegación, orden y visibilidad en la vista previa y en la carta pública. Comprobar que el gesto vertical desplace la carta y que los gestos horizontales recorran las fotos en ambos sentidos.

En Chromium local se comprobó la aceptación de 40 páginas y 10 MiB, el rechazo de 41 páginas, de un archivo que excede el peso máximo por un byte, de texto renombrado, de un PDF corrupto y de un PDF protegido con contraseña. Se verificaron el reemplazo desde Contenido con miniatura, la conservación del PDF anterior tras un error y las vistas Vertical, Horizontal y Libro. Un PDF que excede el límite del enlace autocontenido se pudo guardar como revisión de sesión. En la carta pública de Casa Maguey se comprobaron las flechas del carrusel. Para Café El Patio se validaron carga, reemplazo, eliminación, reordenamiento y visibilidad de fotos en el editor. Tras guardar y publicar, una sesión independiente de Chromium con pantalla móvil y entrada táctil abrió la carta con el orden esperado. Los deslizamientos a izquierda y derecha cambiaron de foto y el vertical desplazó la carta conservando la foto actual.

### Funciones parciales

| Área | Estado |
| --- | --- |
| Cuenta y negocio | Hay una entrada inicial a Core bajo configuración para inicio de sesión, selección de negocio y activación de Menu. Falta validar la integración y persistir los datos de Menu por negocio. |
| Equipo | La sección existe. Faltan invitaciones y administración de permisos. |
| Anuncios | Funcionan en la demo el editor, los filtros y el pop-up. Falta persistir campañas y aplicar el límite de anuncios activos en servidor. |
| Métricas | Priorizar un conteo agregado de aperturas de la carta pública por establecimiento. Una apertura desde un QR cuenta igual que una desde un enlace. La medición de escaneos atribuibles, visitantes únicos y clientes nuevos queda para después. |
| Menú digital e importaciones | Hay código de prototipo para editar platillos e importar datos. Queda fuera de v0.1.0. |

## Alcance final de Menu v0.1.0

- **Carta PDF.** Carga, validación, vista previa, reemplazo, publicación y pausa con URL pública estable. Modos Vertical, Horizontal y Libro. La creación de cartas en Koda, el editor de platillos y las importaciones CSV o POS quedan fuera.
- **Portada editable.** Identidad del negocio y carrusel opcional de hasta cinco fotos JPG, PNG o WebP. En **Menú → Diseño** se pueden cargar, reemplazar, eliminar, reordenar y ocultar las fotos. **Guardar cambios** actualiza el borrador. **Publicar cambios** actualiza la carta pública con el orden guardado.
- **QR y anuncios.** Exportación del QR en PNG, SVG y PDF y un anuncio opcional activo por establecimiento. Las invitaciones de equipo, la rotación de anuncios y las acciones personalizadas del pop-up quedan para después.
- **Métrica inicial.** Contar aperturas de la carta pública por establecimiento y día. Cada carga pública exitosa cuenta una apertura, incluida una recarga. El conteo puede incorporarse después de la promoción. El panel de producción muestra cifras cuando haya un origen de datos real.

## Validación del entorno de pruebas

Pasaron las tres pruebas automatizadas de Core con su implementación y base PostgreSQL embebida. El proveedor local de Amplify Auth de la verificación anterior no respondió en esta ronda. La cuenta AWS consultada devolvió dos buckets de Fidelity y ninguna distribución CloudFront. Los intentos de crear el sandbox de S3 y CloudFront iniciaron rollback por un error de token en CloudFormation. Quedan por confirmar el origen de Core y el bucket y la distribución dedicados a Menu en pruebas. En un iPhone físico con Safari se comprobó con la misma liga de prueba el reemplazo de Casa Maguey por Café El Patio, la pausa y la reactivación. El estado «Carta en pausa» usa Empty de shadcn y ofrece «Volver a cargar».

### Verificación pública del 18 de diciembre de 2026

Amplify confirmó la asociación activa y el certificado emitido para `app.menu.holakoda.com`. La landing en `menu.holakoda.com` conservó su despliegue separado y reenvía al visor la ruta de Café Hola Koda y sus recursos. El botón «Ver menú de prueba» abre la carta con HTTP 200 en el mismo dominio. En Chromium móvil se verificaron el anuncio, el cierre táctil y las cuatro páginas del PDF. El origen directo de Amplify devolvió 206 a una solicitud de rango del PDF de ejemplo. A través de la landing se recibió el archivo completo con 200. Los rangos de cartas persistentes en el CDN de medios siguen pendientes.

El panel respondió por HTTPS con «No pudimos conectar con Koda». Falta publicar el Core independiente por HTTPS y configurar el almacén real de Menu para validar inicio de sesión, publicación, reemplazo, pausa y reactivación en producción. El enrutamiento de la landing se habilitó para la carta de ejemplo y sus recursos. Queda ampliar el enrutamiento a las cartas de negocios cuando esté listo el flujo persistente.

### Core y Menu en producción

- Core independiente en `https://koda-core.amplify.app`, despliegue `kh2uj7ofyz` del commit `8177bbb`. Usa su propio PostgreSQL y el directorio de identidad de Fidelity. Se verificaron salud de la base, login con cuenta de QA, cookie segura, aislamiento por negocio, activación de ambos productos y cierre de sesión.
- Menu en `https://app.menu.holakoda.com`, despliegue `dz5ior7bwn`. La landing de Menu sigue separada en `https://menu.holakoda.com`. Su proxy envía las cartas públicas bajo `/m/` y las lecturas de archivos al runtime de Menu.
- El bucket dedicado `koda-menu-media-548276768137-us-east-2` permanece privado. CloudFront entrega únicamente objetos de `media/`. Se confirmó acceso público directo a S3 rechazado con 403 y solicitudes de rango 206 con los orígenes del panel y del visor. El entorno de Menu conserva permisos acotados con la integración nativa de S3.
- En producción, un negocio ficticio publicó una carta y una foto y reemplazó el PDF. Ambos PNG de QR decodificaron a la misma ruta `/m/`. Una sesión móvil anónima leyó ambas revisiones, vio «Carta en pausa» y volvió a ver el PDF al reactivar. Se cerró la sesión de administración al terminar.
- El perfil de QA comparte ID de usuario y negocio entre Core, Menu y Fidelity. Para incorporar un negocio existente que aún no esté vinculado, se registra en Core su ID de Fidelity, sus administradores y sus permisos por producto. Las tarjetas, los clientes y los sellos quedan en Fidelity. En la revisión de producción se vincularon los tres negocios pendientes, con un administrador y el producto Fidelity activo para cada uno. Una consulta posterior confirmó que los cuatro negocios de Fidelity ya estaban en Core. La activación de Menu sigue a cargo de cada administrador.
- El panel solicita un formulario de carga firmado por cinco minutos y envía el PDF directamente al prefijo privado `uploads/` de S3. Al publicar, el servidor valida el PDF y guarda la copia publicada en `media/`, con entrega por CloudFront. El registro de publicación conserva el mismo slug y el QR al reemplazar el archivo. S3 expira las cargas temporales después de un día.
- En el despliegue `ag5ocstrhu`, el negocio de QA publicó y reemplazó dos PDFs distintos de 10,485,760 bytes cada uno. S3 respondió `204` a las dos cargas directas. CloudFront devolvió los bytes originales y el visor móvil anónimo renderizó cada revisión. Los dos QR exportados se decodificaron a la misma URL pública.

### Fidelity en producción

- Amplify desplegó el commit `a58796e` desde GitHub en `fjqoizexxp`. En Configuración, Core autorizó **Abrir Koda Menu** y el panel abrió el mismo negocio después de iniciar sesión.
- Desde la landing en móvil, **Ver tarjeta de ejemplo** abrió la tarjeta pública sin sesión. Un cliente ficticio se inscribió y recibió un sello. La tarjeta mostró **1 de 8 sellos** después de recargar.

## Paridad de diseño con Koda Fidelity

Pedidos por Benji el 22 de diciembre de 2026, tras comparar Menu (`63df39a`) con Fidelity (`d4c536e`). Implementados el mismo día. Los ajustes que tocan Fidelity están en `docs/sdd/1.3.0-trazabilidad-diseno.md` del repositorio `koda-fidelity-module`, sección «Paridad de diseño con Koda Menu».

| Pantalla | Cambio en Menu | Dónde |
| --- | --- | --- |
| Enlace enviado | Usar la pantalla de confirmación de Fidelity. | `app/forgot-password/page.tsx` y `components/auth/menu-password-reset-forms.tsx` |
| Cómo nos conociste | Usar las opciones de Fidelity actualizadas y agregar íconos. | `sources` en `components/koda-menu/menu-onboarding.tsx` |
| Marca | Separarla de Configuración en una sección propia. | `components/koda-menu/menu-brand.tsx`, `menu-navigation.tsx`, `menu-workspace.tsx` y `menu-settings.tsx` |

### Enlace enviado

- Al enviar la solicitud, la tarjeta «Revisa tu correo» reemplaza al formulario.
- Contiene el ícono de correo en un círculo, el texto «Si **correo** tiene una cuenta, le llegó un enlace para crear una contraseña nueva.», la nota «El enlace sirve una sola vez. Si no llega en unos minutos, revisa el correo no deseado.» y el enlace «Volver al inicio de sesión». Se conserva el panel de marca de Menu.
- El mensaje es el mismo exista o no la cuenta.
- El formulario envía la solicitud sin salir de la página, así que el correo nunca viaja en la URL. Sin JavaScript, la ruta redirige a la misma confirmación sin mostrar el correo.

### Cómo nos conociste

- Se conserva el aspecto actual de Menu, que Fidelity también usa. Cada opción lleva su ícono a la izquierda y la marca de selección a la derecha.
- Menu y Fidelity muestran las mismas opciones, en el mismo orden:

| Orden | Opción | Ícono propuesto (Lucide) |
| --- | --- | --- |
| 1 | Un conocido me lo recomendó | `Users` |
| 2 | Lo vi en redes sociales | `Share2` |
| 3 | Lo busqué en internet | `Search` |
| 4 | Soy usuario del ecosistema Koda | `Blocks` |
| 5 | Lo conocí en un evento | `CalendarDays` |
| 6 | El equipo de ventas hace buen trabajo | `Handshake` |
| 7 | Otro | `Ellipsis` |

«Soy usuario del ecosistema Koda» reemplaza a «Koda Fidelity». «El equipo de ventas hace buen trabajo» es nueva. Los valores internos son los mismos que en Fidelity. La respuesta de Menu solo se guarda en el navegador.

### Marca como sección propia

- **Marca** aparece en el grupo Negocio, como en Fidelity, en la barra lateral y en el menú de teléfono. Usa el ícono `Palette`.
- Nombre, color de marca y logotipo pasan de Configuración a Marca y conservan su estilo actual, que Fidelity también usa.
- Configuración conserva **Tus datos** y el ID del negocio, en solo lectura.
- El aviso al cargar un Logo se mantiene en Marca.

## Pendiente: despliegue automático al integrar

Pedido por Benji el 22 de diciembre de 2026. Falta implementarlo.

**Resultado esperado.** Al integrar un PR en `main`, Menu se publica solo en producción si pasaron sus comprobaciones. Si alguna falla, producción conserva la versión anterior.

**Hoy.** El merge no publica nada: el despliegue se hace a mano con los comandos del [README](../README.md#despliegue). El repositorio no tiene CI propio, solo la vista previa de Vercel, y `main` no está protegida, así que un PR se puede integrar con comprobaciones fallidas.

**Qué falta**

1. Agregar un CI que corra tipos, pruebas y compilación en cada PR y en `main`.
2. Proteger `main` para que exija ese CI antes de integrar.
3. Publicar producción desde `main` solo con el CI aprobado. Fidelity ya publica con cada push a `1.3.0`; hay que decidir si Menu usa ese mismo mecanismo o un paso del CI.
4. Probarlo con un PR correcto y con uno que falle, y documentar cómo volver a la versión anterior.
5. Actualizar el README, que hoy pide la aprobación de Benji antes de cada despliegue a producción.

## Experiencia del cliente que escanea el QR

Cambios hechos a partir de la evaluación del 23 de diciembre de 2026, en local con tamaño móvil y en la demo de producción.

| Antes | Ahora |
| --- | --- |
| El anuncio se abría antes de que cargara la carta. | Se abre cuando la primera página ya se ve. Si la carta falla, no aparece. Conserva su vigencia y el límite de una vez por campaña y sesión. |
| El cliente descargaba el PDF completo y su lector. | Las cartas verticales y horizontales publicadas se muestran como imágenes. |
| Cada página se dibujaba con 1200 px como máximo en su lado mayor. | Las imágenes miden 2160 px de ancho y siguen nítidas al ampliar. |
| El dueño no sabía que su letra sería ilegible en un celular. | Al cargar la carta, un aviso con un ejemplo animado recomienda una versión vertical con letra más grande. |
| Un enlace inexistente mostraba el 404 en inglés. | Muestra «Carta no disponible». La respuesta sigue siendo 404. |
| Si el PDF fallaba, no había forma de volver a intentarlo. | Muestra «Reintentar» y sugiere pedir la carta al personal. |
| Mientras cargaba, se veía un rectángulo gris. | Se ve el logo del negocio con una barra en el color de la carta. Si la carta no tiene logo, o el dueño lo ocultó, se ven unos cubiertos. |
| Horizontal no indicaba que había más páginas. | Muestra «Página 1 de 4» y, si el dueño los deja activos, botones como los de Libro. |
| Un lector de pantalla no podía leer la carta. | Cada página incluye su texto. |
| La pestaña y la pausa no mostraban el negocio. | Muestran su nombre. |
| El anuncio tenía una X pequeña, difícil de ver sobre la foto, y el precio sin centrar. | La X mide 44 px, el botón conserva el naranja de Koda con texto blanco y el precio se centra en celular. |

### Páginas como imágenes

- Al publicar, el navegador del dueño convierte cada página y la sube directo a S3, como el PDF. Usa WebP, o JPG si el navegador no puede crearlo.
- El servidor comprueba el tipo y las medidas en los bytes de cada imagen, su peso (hasta 4 MB) y que haya una por página del PDF. Guarda las imágenes como archivos inmutables y las registra en `pdf.pages`, con su texto.
- Si falla la conversión o la subida, no se publica y la carta anterior queda intacta.
- Las cartas publicadas antes no tienen `pdf.pages`: se leen desde el PDF hasta que se vuelvan a publicar. Libro y las cartas de ejemplo también siguen con el PDF.
- El QR y el enlace no cambian.

Con red lenta simulada (1.6 Mbps y procesador reducido) en el servidor de desarrollo, la primera página de Café Jolgorio pasó de 51 s a 9 s.

### Límites y validación pendiente

- El ancho de la carta sigue siendo el que elige el dueño en Diseño, también en celular.
- El texto para lectores de pantalla sigue el orden interno del PDF. En algunas cartas los precios quedan separados de su platillo, y una carta escaneada no tiene texto.
- Falta probar en iPhone (Safari) y Android reales, escanear un QR impreso y publicar contra S3 y CloudFront reales.

## Imagen al compartir la liga

Al compartir `/m/{slug}`, la vista previa muestra título, descripción y una imagen de 1200 × 630. Se genera con los datos ya publicados; el dueño no configura nada.

- **Imagen.** Logo, nombre del negocio y «Ver la carta» en el color de la carta, sobre el patrón de la portada si el dueño lo activó.
- **Logo.** Sale tal cual se subió, con sus proporciones y sin recorte, también en el patrón. Por ahora ignora la forma elegida en Diseño.
- **Sin logo visible.** Usa el ícono elegido o, si no hay, unos cubiertos. También se ven los cubiertos si el logo no carga.
- **Descripción.** La frase de portada. Si no hay, «Consulta la carta de {negocio}».
- **Carta en pausa o enlace autocontenido.** Imagen genérica de Koda Menu. Un enlace inexistente responde 404, sin vista previa.
- **Caché.** La dirección de la imagen incluye la versión publicada. Una app puede conservar un tiempo la vista previa de una liga ya compartida.
- **Buscadores.** La carta conserva `noindex`.

El código está en `lib/koda-menu/share-image.tsx` y `app/m/[slug]/og/route.ts`. La fuente va en TTF, en `assets/fonts`, porque el generador no lee WOFF2. **Pendiente:** comprobar la imagen en Amplify con un logo servido desde CloudFront, y la vista previa en WhatsApp.

### Pendiente en Koda Core: forma del logo

**Estado: propuesto, sin código.** El negocio elegiría una vez cómo se muestra su logo, y Menu y Fidelity lo respetarían.

- **Opciones.** Original (inicial), Cuadrado, Redondeado y Círculo. Original no recorta ni cambia proporciones.
- **Hoy.** Core guarda `brand_color` y `logo_url`, pero no la forma, y no tiene una operación para editar el perfil después del alta. Menu guarda `coverMarkShape` en cada carta y Fidelity tiene su propio selector.
- **En Core.** Agregar el dato al negocio, devolverlo en `GET /v1/businesses/{id}` y permitir que un administrador lo cambie.
- **En Menu.** Mostrar la preferencia en Marca, incluirla en la publicación y usarla en esta imagen y su patrón. Una carta publicada sin el dato se muestra como Original.
- **Por decidir.** Si la forma elegida en una carta o en un QR prevalece sobre la preferencia del negocio, y si el cambio se aplica a cartas publicadas o espera a la siguiente publicación.

## Propuesta: dos versiones de un mismo menú

**Estado: en evaluación. No hay código.** Queda fuera de v0.1.0, que admite un PDF activo por establecimiento. Koda Menu es gratuito, así que antes de construirlo hay que comprobar que la función sirve y que su costo se justifica.

**Problema.** Una carta diseñada para imprimirse suele tener varias columnas y letra pequeña. En un celular obliga a acercarla. Hoy el negocio tiene que elegir entre su carta original y una adaptada.

**Propuesta.** Un menú puede tener dos PDF con el mismo contenido: **Carta completa** y **Versión para celular**. Comparten el enlace, el QR, la portada y el anuncio. El alcance es solo ese par. No incluye más versiones, idiomas, horarios ni sucursales.

### Experiencia

- **Cliente.** Al abrir el enlace en un celular ve la versión para celular. En una pantalla más ancha ve la carta completa. Un botón permite cambiar entre las dos y la elección se conserva durante la visita.
- **Dueño.** En **Menú → Contenido** sube la carta completa y, si quiere, agrega la versión para celular. Cada una se reemplaza o elimina por separado. La vista previa de **Móvil** y **Escritorio** muestra la que corresponde.
- **Aviso de letra pequeña.** Ofrece «Agregar versión para celular». Si esa versión ya existe, solo se revisa la letra de esa.
- **Una sola versión.** La carta funciona como hoy, sin botón para cambiar.

### Datos y publicación

- La publicación conserva `pdf` como carta completa y agrega un campo opcional para la versión para celular, con la misma forma: nombre, archivo, peso y `pages`. Las cartas publicadas siguen siendo válidas sin migración.
- Las dos versiones se publican juntas en una misma revisión. Si falla la carga de una, no cambia ninguna.
- La pausa, el enlace y el conteo de aperturas son del menú, no de cada versión.
- El visor descarga solo la versión que muestra. La otra se descarga cuando el cliente la pide.
- Cada archivo respeta los límites actuales de 10 MB y 40 páginas, lo que duplica el almacenamiento máximo por negocio.

### Evaluación antes de construir

- **Eficacia.** Medir cuántas cartas nuevas tienen letra pequeña y cuántos negocios suben otra versión después del aviso. Si la mayoría corrige su único PDF, la segunda versión aporta poco. Hoy no se registra ninguno de esos datos.
- **Costo.** Calcular el costo mensual por negocio con un PDF y con dos. El almacenamiento puede llegar al doble. La descarga por visita casi no cambia, porque el visor abre una sola versión.
- **Precio.** Si el costo no se justifica en el plan gratuito, ofrecerla como función de un plan de pago e incluirla después en la página de precios.

### Decisiones pendientes

1. Decidir, con esa evaluación, si se construye.
2. Definir si va en el plan gratuito, que hoy permite un PDF activo, o en uno de pago.
3. Definir si formato, tamaño y separación se ajustan por versión o se comparten.
4. Decidir cómo avisar al dueño cuando actualiza una versión y la otra queda con precios anteriores.

### Criterios de aceptación

- El mismo QR abre la versión para celular en un teléfono y la carta completa en una computadora.
- Cambiar de versión no recarga la página ni vuelve a mostrar el anuncio.
- Quitar la versión para celular y publicar deja la carta completa en todos los dispositivos.
- Una carta publicada antes de este cambio se abre igual que antes.

## Decisión: carrusel de portada fuera de la versión inicial

**Estado: decidido, sin aplicar.** El carrusel no se ofrecerá en la versión inicial. Hoy el código todavía lo permite: en **Menú → Diseño → Configuración de portada → Carrusel de portada**, el dueño puede activarlo y subir hasta cinco fotos. Esta decisión prevalece sobre las menciones al carrusel como parte de v0.1.0 en este documento.

**Motivo.** Koda Menu es gratuito y cada foto suma almacenamiento y descarga en cada visita. Falta evaluar ese costo. El carrusel también empuja la carta hacia abajo en un celular. Puede volver como función de un plan Pro.

**Al aplicarlo**

- Ocultar el módulo en Diseño y rechazar fotos de portada nuevas en el servidor. Ocultarlo solo en el panel no evita el costo.
- Conservar el carrusel en la carta de ejemplo Café Hola Koda. Son cuatro imágenes propias de Koda, incluidas en el repositorio, y muestran la función sin abrirla a los negocios.
- Conservar los datos y el código del carrusel para poder activarlo por plan.

**Por definir**

1. Qué pasa con las cartas ya publicadas que tienen fotos: conservarlas o retirarlas al volver a publicar.
2. Costo mensual por negocio con cinco fotos, y si justifica incluirlo en Pro.

## Avisos legales genéricos

Koda Menu y Koda Fidelity usan por ahora **textos genéricos, sin revisión legal**. Benji lo decidió el 24 de diciembre de 2026.

| Producto | Texto | Dónde vive |
| --- | --- | --- |
| Menu | Aviso de privacidad, `menu.holakoda.com/privacidad/` | `src/privacidad.html` en `koda-menu-landing` |
| Menu | Términos de uso, `menu.holakoda.com/terminos/` | `src/terminos.html` en `koda-menu-landing` |
| Fidelity | Aviso de privacidad, `app.fidelity.holakoda.com/privacidad` | `app/privacidad/page.tsx` en `koda-fidelity-module` |

Fidelity no tiene términos de uso. **Falta** que una persona de legal revise los textos y agregar la razón social, el RFC y el domicilio de ZIVELO. Si Menu empieza a guardar otros datos, por ejemplo métricas de visitas, hay que actualizar su aviso.

## Pendientes para promover v0.1.0

**Responsables y alcance.** Las pruebas y la revisión de seguridad de Menu las lleva Raúl. El reconocimiento de cuentas entre Menu y Fidelity, en ambos sentidos, queda fuera de v0.1.0.

1. **Validar el acceso contra Core.** `codex/menu-v0.1.0` parte de `b7d2d96`. El acceso y la autorización de publicación por negocio se probaron con Core simulado. Falta la prueba con el origen, la sesión y las cuentas del entorno de promoción.
2. **Verificar almacenamiento y entrega en AWS.** La plantilla de S3 y CloudFront está en el repositorio. Falta verificar el rol del proceso, OAC, CORS, respuestas 206 y el límite de entrada del hosting con un PDF de 10 MiB y cinco fotos. Definir la retirada de archivos que ya quedaron sin referencia.
3. **Verificar el enrutamiento público y repetir la prueba en dispositivos reales.** Comprobar que el enlace de la landing y el QR llegan al visor en `menu.holakoda.com/m/{slug}` y que el panel queda en `app.menu.holakoda.com`. Abrir el mismo QR en iPhone y Android antes y después del reemplazo y la pausa. Validar el carrusel, la vigencia del anuncio y los límites de un PDF y un anuncio activo por negocio.
4. **Validar el artefacto de promoción.** La rama integrada pasó TypeScript, compilación de producción y una prueba de humo con dos hosts locales, Core simulado y almacenamiento en disco. Ambos QR exportados antes y después del reemplazo decodificaron a la misma URL pública bajo `/m/`. Se verificaron la pausa, la reactivación, la ruta anterior y el bloqueo del panel en el host público. Falta la prueba de humo con la configuración real del entorno de promoción. El despliegue de Menu queda pendiente.

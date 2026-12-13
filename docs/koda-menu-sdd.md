# Koda Menu · SDD del MVP

**Estado: prototipo funcional con datos de prueba (mock). El MVP sigue en desarrollo.**

El MVP gratuito permite que un negocio publique su carta PDF con su identidad y la comparta mediante un enlace y un QR permanentes. El plan gratuito permite activar Menu para un establecimiento por cuenta y publicar un PDF activo en ese establecimiento. Las visitas quedan sujetas a capacidad global y uso razonable, sin cuota comercial por establecimiento.

## Experiencia de lanzamiento

- **Onboarding.** Con el perfil del establecimiento resuelto, la acción principal es «Subir PDF». El negocio valida y previsualiza el archivo, publica la carta, copia el enlace y descarga la pieza del QR en PNG, SVG o PDF. Puede reemplazar el archivo conservando el enlace y despublicarlo temporalmente. El editor digital, CSV y POS quedan fuera del flujo de lanzamiento. «Crea tu menú aquí · Próximamente» queda como propuesta de estado vacío.
- **Personalización.** Probar nombre, logotipo opcional y color básico. La vista previa muestra la identidad, el modo de lectura y el anuncio configurado. La carta pública muestra al pie el icono naranja de Koda y el texto «Publicado con Koda Menú» en una línea compacta con fondo transparente. El texto de bienvenida y la galería existen en la demo y su inclusión sigue abierta.
- **Anuncios.** Un pop-up opcional del establecimiento, con imagen o texto y enlace HTTPS opcional. En Operación → Anuncios se puede filtrar por Todos, Activos e Inactivos. La creación y edición se realizan desde un panel lateral. El dueño puede previsualizarlo, reemplazarlo y desactivarlo. El plan gratuito admite un solo anuncio activo por establecimiento. La carta evalúa la vigencia al abrirse. El inicio y el fin son inclusivos en la zona horaria de Ciudad de México y cada fecha omitida deja abierto ese extremo. Si el anuncio está activo, vigente y habilitado por el interruptor global del menú, se muestra como máximo una vez por campaña y sesión. El diálogo entra con una animación que respeta la preferencia de movimiento reducido, ofrece un cierre independiente y centra «Ver carta». Los pilotos pueden explorar excepciones temporales por establecimiento y mostrar como máximo un pop-up por visita. La rotación, la biblioteca y la programación avanzada quedan pendientes de validación.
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

El borrador actual usa `accent` para el color visual de la carta. La demo permite elegir si la carta sigue **Color de marca** o usa un color personalizado. Cuando ambos productos lean el valor compartido de Core, los cambios de marca llegarán a las cartas que lo siguen y los colores personalizados seguirán vigentes. El PDF, el modo de vista, el anuncio y el slug son datos propios de Menu.

Al integrar Core, la primera activación muestra **Continuar con mi cuenta Koda**. El servidor verifica sesión, membresía y permiso de activación antes de reutilizar el perfil. Si hay varios negocios autorizados, el usuario elige uno dentro de los derechos del plan. Un perfil completo abre directamente «Subir PDF». Si faltan datos obligatorios, se solicitan solo esos datos. Las visitas posteriores reutilizan la sesión Koda. Antes de activar la integración, probar sesión vencida, falta de permisos, intento de acceso a otro negocio y cambios de color en cartas que siguen la marca o usan un color propio.

Fuente de campos: `prisma/schema.prisma` y `app/api/onboarding/route.ts` de Koda Fidelity. El hilo define el comportamiento esperado. Los campos obligatorios de Core y el mapeo de identificadores entre sistemas siguen pendientes.

## Botón principal

Usar la variante `default` del componente compartido `Button` para acciones principales como **Publicar carta**, **Nuevo anuncio**, **Guardar cambios** y **Ver carta**. El fondo usa el naranja Koda original del tema (`#FF6B35` en el panel claro) y el texto y los iconos son blancos. Al pasar el cursor, el fondo conserva el mismo color al 90 % de opacidad. La variante conserva un anillo de foco visible y reduce su opacidad cuando está deshabilitada. Usar variantes de contorno, secundarias o de enlace para las acciones complementarias.

## Estado de la demo local

Con `pnpm dev`, `/koda-menu` abre el Panel. **Demos** cambia entre Café El Patio y Casa Maguey. Cada negocio tiene su propio perfil mock y su propia carta PDF. Los dos perfiles y sus portadas usan el terracota de las cartas de ejemplo (`#A44A29`). Café El Patio incluye anuncios de prueba y Casa Maguey recupera su carta con fotografías y comienza sin anuncios. En desarrollo, `/koda-menu?onboarding=1` permite probar la carga inicial desde cero.

| Área | Implementado en la demo |
| --- | --- |
| Panel | Resumen de la carta, anuncio activo, estado de publicación y accesos a vista previa, edición y copia del enlace. Visitas, escaneos de QR y clientes nuevos son métricas de ejemplo. |
| Contenido | Miniatura de la primera página, nombre, peso, número de páginas y fecha de actualización. Carga por archivo o arrastre. Reemplazo, descarga y eliminación desde el menú contextual. |
| Diseño | Visualización del PDF y configuración modular de portada, con vista previa en móvil o escritorio. Los cambios de portada se guardan en el borrador antes de publicar. |
| Configuración | «Mostrar anuncios» comparte estado con el Panel y Contenido. Al apagar el interruptor se oculta el anuncio de la carta. La configuración de cada anuncio se conserva. |
| Anuncios | Lista con filtros Todos, Activos e Inactivos, miniaturas, vigencia y acciones por fila. Alta y edición mediante panel lateral con imagen, texto, precios opcionales, enlace HTTPS y fechas. Café El Patio incluye tres anuncios, uno activo. Todos, Activos e Inactivos comparten el mismo estado vacío de shadcn **Empty**. En Casa Maguey, las tres pestañas invitan a crear el primer anuncio desde **Nuevo anuncio**. Si el negocio tiene anuncios y un filtro no devuelve resultados, se sugiere cambiar el filtro. |
| Código QR | Sección de Operación con formatos impresos, vista previa, fondo, orden, identidad y exportación. Los ajustes de la pieza son temporales. |
| Publicación | Vista previa del borrador y de la revisión publicada. Enlace autocontenido con acciones para abrir y copiar. La pausa y la reactivación se prueban en el mismo navegador. |
| Perfil | Nombre, logotipo, color e ID de negocio con la estructura de Fidelity. Los datos del negocio y los cambios de la administración viven en memoria. |

### Configuración de portada

- **Texto, color y carrusel.** Cada módulo tiene un interruptor. Al desactivarlo, se ocultan sus controles y su contenido en la carta, y el borrador conserva los datos. El selector de color muestra primero el color de marca cuando existe. Sin acento se usa el estilo neutro. El carrusel admite hasta cinco imágenes JPG, PNG o WebP y permite reemplazarlas, eliminarlas y reordenarlas. En la carta, la primera imagen abre el carrusel y se puede navegar con flechas o gestos táctiles cuando hay más de una.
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
| Vertical | Tamaño 60–100 %, separación 0–48 px y redondeo 0–24 px. | Apila las páginas y las renderiza conforme se acercan al área visible. |
| Horizontal | Tamaño 60–100 %, separación 0–48 px y redondeo 0–24 px. | Muestra una página por posición con deslizamiento lateral y navegación por teclado. |
| Libro | Tamaño 60–100 %, sujeto al ancho máximo del visor de libro. | Prepara las páginas antes de abrir el libro y las muestra con vuelta de página. |

## Publicación de PDFs para el lanzamiento

La demo acepta PDFs de hasta 10 MiB y 40 páginas, pero el enlace autocontenido admite hasta 256 000 bytes de JSON antes de comprimir. El borrador vive en memoria. Para el piloto, un PDF empacado con la app permite probar el visor y medir transferencia. Para que cada negocio pueda subir y publicar, hace falta almacenamiento persistente.

La alternativa principal es **S3 privado con CloudFront** para servir el PDF directamente al navegador. La URL del QR corresponde a la página estable del establecimiento. Un registro de publicación vincula el slug con la revisión activa y su configuración. El archivo permanece privado mientras se valida. Al reemplazarlo, publicar primero la nueva referencia y retirar el objeto anterior después. Si la subida, la validación o el cambio de referencia falla, la carta anterior sigue visible. Contemplar reemplazos concurrentes y limpieza de subidas abandonadas.

Probar PDF.js con caché larga para archivos de revisión inmutables y revalidación de la referencia pública. Verificar CORS, solicitudes de rango y respuestas 206. Medir la primera página legible, bytes, solicitudes y memoria con cartas de texto, fotos y escaneos en Android, iPhone y conexiones móviles. Fijar después máximos de peso, páginas y complejidad, aplicados también en servidor. La vista vertical es el punto de partida propuesto. El visor nativo puede servir de respaldo y la conversión a imágenes se evalúa si PDF.js no cumple los objetivos móviles.

Verificar las cuotas y costos en la cuenta de Zivelo. Amplify Gen 3 Basic publica 100 GB de transferencia y 1 millón de solicitudes para su CDN, con pausa al agotar el cupo. La distribución independiente de archivos tiene su propio consumo y S3 puede generar cargos. La división de backends entre Fidelity y Core es una hipótesis por validar. [Amplify Gen 3](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html) · [CloudFront](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) · [S3](https://aws.amazon.com/s3/pricing/)

## Pendientes para completar el MVP

1. **Persistencia y acceso por negocio.** Definir la fuente de verdad del perfil e implementar autenticación, membresía y autorización. Persistir carta, diseño, anuncios y revisiones. Verificar que se recuperen al volver al panel y que un negocio solo pueda modificar sus datos.
2. **Publicación real del PDF.** Validar el archivo en servidor, almacenar los objetos y reemplazar la revisión activa de forma segura. Implementar una URL estable para que el QR ya descargable siga apuntando a la revisión activa y hacer efectiva la pausa para visitantes en cualquier navegador. El enlace de prueba de la demo es por revisión y la pausa se limita al almacenamiento local del navegador.
3. **Operación del plan gratuito.** Aplicar el límite de un establecimiento por cuenta, un PDF publicado y un anuncio activo desde la lógica persistente. Confirmar los límites de archivos, las cuotas de la cuenta AWS y el costo del piloto. El Panel usa métricas de ejemplo. Queda por definir qué métricas de uso se medirán en el piloto.
4. **Validación de lanzamiento.** Abrir el mismo QR en varios dispositivos antes y después de reemplazar el PDF. Simular una carga fallida y comprobar que la carta anterior siga disponible. Verificar pausa y reactivación desde otro dispositivo, vigencia y frecuencia del pop-up, teclado y foco, y rendimiento del visor en dispositivos y redes móviles.

La sesión compartida con Core, la rotación de anuncios y los botones configurables como «Agendar evento» o «Reservar» quedan como mejoras futuras.

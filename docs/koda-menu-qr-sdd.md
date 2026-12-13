# SDD del generador de códigos QR

## Flujo y alcance

**Operación → Código QR** está en la navegación de escritorio y móvil. Los formatos aparecen arriba. En escritorio, los ajustes quedan a la izquierda y la vista previa y la descarga a la derecha. En pantallas estrechas se apilan. Solo se previsualiza y descarga la pieza seleccionada.

Menú usa el enlace de la publicación activa del establecimiento o el de su carta pública de ejemplo. Una publicación pausada, una revisión sin enlace compartible o un borrador sin publicar bloquean la descarga. El enlace relativo se resuelve contra el origen actual. El enlace autocontenido de la demo puede depender del fragmento de cada revisión. La [publicación estable de producción](koda-menu-sdd.md#publicación-de-pdfs-para-el-lanzamiento) debe conservar el destino al reemplazar el PDF.

Los ajustes de la pieza viven en memoria. Cambiar de formato conserva los ajustes compartidos y recupera el mensaje principal y el orden de ese formato. Salir de la sección o cambiar de negocio reinicia el editor. Las imágenes cargadas en el QR son temporales y cada ubicación tiene su propia imagen.

## Formatos

| Formato | PDF en mm | Composición inicial |
| --- | --- | --- |
| QR crudo | 50 × 50 | Solo la matriz con su margen blanco de lectura. |
| Tarjeta vertical | 90 × 127.5 | Título, «Descubre nuestro menú», QR. |
| Tarjeta horizontal | 127.5 × 82.5 | Título, «Escanea para ver el menú», QR, centrados en una pieza apaisada. |
| Tent de mesa | 90 × 240 | Dos caras en sentidos opuestos con línea de doblez. |
| Sticker circular | 90 × 90 | Título, QR, «Ver menú». Las esquinas fuera del círculo son transparentes en PNG y SVG. |
| Posavasos cuadrado | 95 × 95 | Título, QR, «Ver menú», con esquinas redondeadas. |

El título y el mensaje principal empiezan activos y el mensaje secundario empieza desactivado y vacío, al final del orden de los formatos decorados. Todos los textos son opcionales. El mensaje principal admite hasta 64 caracteres y el secundario hasta 55. El placeholder secundario «Escribe un mensaje complementario» sigue la convención de captura de Fidelity. Los bloques ocultos o vacíos liberan su espacio.

## Variables y composición

| Control | Contrato |
| --- | --- |
| Separación | Valor compartido entre 4 y 20 px del lienzo, en pasos de 2 px, con 16 px iniciales. **Interna** ajusta la separación entre bloques visibles. **Interna y bordes** usa el mismo valor como margen mínimo. El conjunto permanece centrado horizontal y verticalmente. En formatos compactos se limita el tamaño del QR y el contorno circular restringe el ancho disponible. |
| Fondo | Módulo plegable. **Color del fondo** va antes de **Patrón** y parte del color de marca. Usa el selector de Menú con HEX, muestras, selector nativo y cuentagotas cuando el navegador lo admite. Por defecto usa Cafetería. Opciones de fondo liso, patrones por rubro de Fidelity, un ícono del catálogo o el ícono del negocio. |
| Orden | Título, mensaje principal, QR y mensaje secundario se reordenan desde el asa de cada elemento por arrastre o con las flechas. Los elementos desactivados conservan su posición configurable. El nombre y el identificador de marca se centran juntos. |
| Título | Usa el nombre del negocio. El logo o ícono a su izquierda es opcional y tiene un selector independiente. |
| Recuadro blanco | **Fondo blanco alrededor del QR** agrega un borde adicional fuera de la matriz. El margen blanco propio de la matriz se conserva al desactivarlo. |
| Centro del QR | Se configura en el bloque plegable del QR. Su activación, logo, ícono y formas son independientes de los del título. |
| Exportación | PNG, SVG o PDF de la única pieza seleccionada, usando la misma composición de la vista previa. |

Los controles conservan nombres accesibles. El orden anuncia el resultado de cada movimiento. Los despliegues y cambios de formato respetan la preferencia de movimiento reducido.

## Módulo compartido de logo o ícono

[MenuLogoIconPicker](../components/koda-menu/menu-logo-icon-picker.tsx) agrupa las pestañas, el [cargador de logo](../components/koda-menu/menu-cover-logo.tsx), el [catálogo con búsqueda](../components/koda-menu/menu-icon-picker.tsx) y los radios de forma. [MenuOptionalSection](../components/koda-menu/menu-fields.tsx) controla activación, animación y acceso al contenido plegado. La portada usa el selector directamente y cada ubicación del QR lo monta con [MenuQrMarkPicker](../components/koda-menu/menu-qr-mark.tsx). Se reutiliza el módulo completo para mantener los mismos controles y restricciones. Las formas y las pestañas usan texto e iconos del color de primer plano del tema. Solo el borde y el fondo marcan la selección con color de acento, igual que **Formato de la pieza**.

- **Logo.** Cuadrado, redondeado o circular. Carga JPG, PNG o WebP de hasta 10 MiB. La preparación de Menú reduce el lado mayor a un máximo de 900 px y limita la URL de datos procesada a 1 000 000 de caracteres. En el QR se puede partir del logo del negocio, reemplazarlo temporalmente o restaurarlo.
- **Ícono.** Cuadrado, cuadrado con esquinas redondeadas y circular. La silueta afecta el fondo del glifo en la portada, al lado del nombre y en el centro del QR. Se puede elegir en el catálogo o usar el del negocio si existe. El patrón repetido de fondo utiliza el glifo sin la silueta del distintivo.
- **Estado.** Cada instancia conserva la pestaña, logo, ícono y sus formas al alternar de fuente. En el QR, los dos distintivos empiezan apagados. En portada, la forma del ícono se guarda en `coverIconShape`; el valor histórico `rectangle` sigue siendo válido al leer los datos y se muestra con esquinas redondeadas. El selector ofrece las tres formas actuales.
- **Centro.** La zona de módulos reservada siempre es cuadrada y se limita al 17 % del lado del SVG del QR. La forma se dibuja dentro de esa reserva. Al desactivar el distintivo, se recalcula la matriz completa. Este límite geométrico es exclusivo del centro.

## Codificación, archivos y límites

- `qrcode.react` genera una matriz negra sobre blanco con una zona de lectura de cuatro módulos. Los límites se miden en bytes UTF-8. Se solicita corrección H hasta 58 bytes, M hasta 1 800 y L hasta 2 953, con mejora automática cuando cabe en la misma versión. Un enlace superior a 2 953 bytes bloquea la descarga.
- El distintivo central requiere una URL de hasta 58 bytes. A nivel H, ese límite evita versiones con patrones centrales de alineación. El distintivo del título puede usarse con cualquier enlace admitido. QR crudo omite distintivos, fondos, orden y textos.
- SVG serializa la misma pieza de la vista previa e incrusta los logos. PNG rasteriza a 6× el tamaño lógico. PDF usa ese raster con las dimensiones físicas indicadas. El tent incorpora la línea de doblez. Las fuentes del SVG dependen del sistema desde el que se abre.
- Los enlaces de desarrollo, como `localhost`, requieren que el lector pueda acceder a ese origen. Para lanzamiento queda pendiente probar con cámara los archivos descargados a tamaño físico, especialmente un QR con distintivo central o un destino denso en un formato compacto.

## Mapa de implementación

| Responsabilidad | Archivos |
| --- | --- |
| Navegación y adaptador de destino | [Navegación](../components/koda-menu/menu-navigation.tsx), [workspace](../components/koda-menu/menu-workspace.tsx), [publicación](../lib/koda-menu/publication.ts). |
| Estado y ajustes | [Sección QR](../components/koda-menu/menu-qr-section.tsx), [orden](../components/koda-menu/menu-qr-element-order.tsx) y [estado de marca](../components/koda-menu/menu-qr-mark.tsx). |
| Patrones | [Catálogo](../lib/koda-menu/qr-patterns.ts) y [muestras](../components/koda-menu/menu-qr-pattern-picker.tsx). |
| Composición y archivos | [Artwork SVG](../components/koda-menu/menu-qr-artwork.tsx) y [exportador](../components/koda-menu/menu-qr-export.tsx). |
| Logo e ícono compartidos | [Selector](../components/koda-menu/menu-logo-icon-picker.tsx), [forma de portada](../components/koda-menu/menu-cover-shape.ts), [editor](../components/koda-menu/menu-cover-editor.tsx) y [vista de portada](../components/koda-menu/menu-view.tsx). |

## Verificación de cierre

Se comprobó en Café El Patio el centrado, el reordenamiento por arrastre y teclado, la tarjeta vertical y el posavasos «Ver menú». También se probaron las formas del ícono en el título, el centro del QR y la portada. Se descargó la tarjeta vertical en PNG, SVG y PDF y se verificó que el SVG conserva las formas del título y del centro. La copia preparada para commit pasó TypeScript y la compilación de producción. El escaneo con cámara a tamaño de impresión queda pendiente.

## Prompt para trasladar el editor a Fidelity

> Trabaja en `ZIVELO-MX/koda-fidelity-module`. Lee su `AGENTS.md` y su SDD, y usa `docs/koda-menu-qr-sdd.md` del `main` de `ZIVELO-MX/koda-menu` como contrato. Sustituye la interfaz actual de QR de Fidelity, partiendo de `app/dashboard/(main)/qr-codes/[cardId]/card-qr-client.tsx`, por el mismo editor y flujo que Menú. Conserva autorización por negocio, selección de tarjeta, enlaces y la URL de alta `/join/{card.id}`. Conserva o redirige los accesos existentes, incluida la vista previa, para evitar dos editores en paralelo.
>
> Adapta nombre, color, logo, ícono, texto inicial y URL al recurso de Fidelity. Reutiliza sus patrones y componentes base equivalentes. Mantén los seis formatos y dimensiones, campos opcionales, orden por arrastre y teclado, centrado y separación, fondo, QR crudo y PNG, SVG y PDF. Usa el módulo completo de logo o ícono del SDD para el título y el centro, con estados y formas independientes. Respeta los límites de URL, corrección, zona de lectura y excavación. Adapta la incrustación de logos a los orígenes autorizados de Fidelity y conserva el carácter temporal de los ajustes.
>
> Actualiza el SDD de Fidelity. Verifica autorización, destino de alta real, estados sin enlace, formatos y descargas, formas, clips, teclado y movimiento reducido. Prueba con cámara el QR crudo y el que lleva distintivo. Registra las pruebas, la ruta final y lo que quede pendiente para impresión.

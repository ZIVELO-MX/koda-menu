# Koda Menu · SDD del MVP

## Inicio y carta activa

El onboarding está desactivado por defecto. Se puede previsualizar en desarrollo con `/koda-menu?onboarding=1` o activar con `KODA_MENU_ONBOARDING=1`. El flujo reutiliza los pasos de Fidelity, muestra a la derecha una vista previa del formato y pide el nombre del negocio antes de abrir Editar. Cada negocio configura un formato en el onboarding. Las opciones son Menú digital, PDF continuo y PDF libro. Continuar abre **Editar** con un borrador vacío en ese formato. Editar permite crear la carta digital desde cero, agregar categorías y fotos, o importar productos mediante CSV o una exportación de Koda POS. En los formatos PDF, Editar permite cargar el archivo y, en vista continua, configurar el espacio entre páginas.

El borrador activo tiene un solo formato durante esta sesión. La revisión publicada conserva el contenido y el formato que tenía al publicarse. La sesión de prueba vive en memoria y carga el perfil digital de ejemplo al recargar el panel con el onboarding desactivado.

## Navegación y administración

**Decisión pendiente · Menú digital.** Las pestañas del editor se mantienen centradas como solución provisional. Queda por definir la navegación de Menú digital y la ubicación final de sus acciones de vista previa y publicación.

- **Menú** abre el espacio de trabajo. Las pestañas **Editar**, **Diseño**, **Vista previa** y **Publicación** se mantienen en el encabezado del contenido como acciones de una misma carta.
- **Configuración** reúne el nombre del restaurante y el perfil de administración. La foto de perfil pertenece al panel. Las fotos de portada se gestionan en Diseño y las de platillos en Editar.
- **Equipo** tiene un destino propio que comunica su disponibilidad futura. Las invitaciones y los permisos se implementarán en otra etapa.
- En escritorio, la barra lateral sigue el patrón de Fidelity. El botón junto al logo pliega la barra. Cuando está plegada, el logo ocupa el control para desplegarla. La barra conserva la transición de ancho, los nombres accesibles y los tooltips. En móvil, la barra inferior reúne Carta, Configuración y Menú. Menú abre un panel de pantalla completa con el perfil y las secciones agrupadas, y se cierra al elegir un destino. El menú de perfil reutiliza el componente de Fidelity y muestra el correo y el acceso a Configuración. Las transiciones respetan la preferencia de movimiento reducido.

## Publicación e integración

Koda POS puede exportar productos al borrador del menú digital mediante el contrato de inventario versionado. El negocio revisa el borrador y decide cuándo publicarlo. Menu sirve la carta en una URL pública. El MVP usa enlaces por revisión que contienen el contenido comprimido y muestra revisiones grandes en la sesión de prueba. La misma vista pública admite una fuente de revisiones persistente en una fase posterior.

## Demos

El selector flotante **Demos** solo aparece en desarrollo. Carga un perfil con una carta completa para cada formato. Las cartas tienen URLs fijas `/menu/demo-digital`, `/menu/demo-pdf-continuo` y `/menu/demo-pdf-libro`. Las ediciones de un perfil siguen el flujo de borrador y publicación por revisión.

# Koda Menu

Prototipo local de Koda Menu para crear y publicar una carta PDF. El MVP sigue en desarrollo. Reutiliza componentes visuales de Koda Fidelity.

## Desarrollo local

Requiere Node.js 22.18 o posterior y pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre `http://localhost:3000/koda-menu` para ver el Panel con datos de ejemplo. En desarrollo, **Diseño → Visualización del PDF** permite comparar los modos Vertical, Horizontal y Libro con la misma carta. Abre `/koda-menu?onboarding=1` para probar la carga desde cero. En **Anuncios** puedes activar y previsualizar un diálogo que se abre al visitar la carta publicada.

La administración funciona en memoria con perfiles de prueba. Las revisiones de prueba se comparten mediante enlaces autocontenidos. La pausa de esos enlaces se aplica en el mismo navegador. El inventario de ejemplo usa el contrato versionado de integración con Koda POS.

- [SDD](docs/koda-menu-sdd.md)
- Contrato de inventario en `lib/koda-menu/import.ts`

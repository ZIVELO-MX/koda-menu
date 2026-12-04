# Koda Menu

MVP independiente para crear y publicar la carta de un restaurante. Reutiliza componentes visuales de Koda Fidelity.

## Desarrollo local

Requiere Node.js 22.18 o posterior y pnpm 11.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abre `http://localhost:3000/koda-menu`. En desarrollo, **Demos** permite alternar entre menú digital, PDF continuo y PDF libro. El onboarding está desactivado por defecto. Puedes verlo en `/koda-menu?onboarding=1`.

La administración funciona en memoria con perfiles de prueba. Las revisiones publicadas se comparten mediante enlaces autocontenidos. El inventario de ejemplo usa el contrato versionado de integración con Koda POS.

- [SDD](docs/koda-menu-sdd.md)
- Contrato de inventario en `lib/koda-menu/import.ts`

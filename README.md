<p align="center"><img src="public/logo.svg" width="96" alt="EclipseDraw" /></p>

# EclipseDraw

Pizarra para dibujar diagramas y sistemas completos en un lienzo infinito. Funciona en el navegador, sin cuenta ni servidor.

## Qué hace

- **90 piezas con buscador:** básicas, flujo, backend, nube, frontend y app. También se encuentran por marca: "lambda", "s3", "redis".
- **Zonas y pantallas** que se llevan lo que tienen dentro al moverlas.
- **Conexiones que siguen a las formas:** dibuja una flecha de una a otra, o usa los botones + para crear la siguiente ya unida.
- **Lápiz, texto, líneas y borrador.** Trazo limpio o a mano.
- **Selección múltiple,** grupos, alineación, guías al mover, copiar y pegar, deshacer y rehacer.
- **Bases de datos relacionales:** tablas, columnas y relaciones editables con código [DBML](https://dbml.dbdiagram.io/docs) (el de dbdiagram.io) o escribiendo directamente sobre cada tabla.
- **Bloquear elementos** y menú de clic derecho con capas, copiar como PNG o SVG y más.
- **Tema oscuro y claro.** Los dibujos se adaptan al cambiar.
- **Exporta a PNG o SVG,** con o sin fondo, todo o solo la selección.
- **Todo en tu equipo:** guardado automático en el navegador y archivos `.eclipsedraw` (JSON) que eliges dónde poner. No se envía nada a ningún servidor.

Pulsa `?` en la app para ver los atajos.

## Desarrollo

Necesitas Node 22.12 o superior y [pnpm](https://pnpm.io).

```bash
pnpm install
pnpm dev      # servidor local
pnpm test     # pruebas
pnpm lint
pnpm build    # versión final en dist/
```

## Organización

| Carpeta | Contenido |
|---|---|
| `src/types.ts` | Modelo de los elementos del dibujo |
| `src/lib` | Geometría, formas, texto, colores, archivos y exportación |
| `src/store` | Estado (Zustand), historial y guardado automático |
| `src/hooks` | Gestos del lienzo y atajos de teclado |
| `src/components` | Interfaz; `Scene.tsx` dibuja tanto el lienzo como lo exportado |

Para añadir una forma: su nombre en `ShapeKind` (`src/types.ts`) y, en `src/lib/shapes.ts`, sus datos en `SHAPES`, sus trazos en `shapePaths` y su grupo en `CATEGORIES`. Si basta con un icono de [Lucide](https://lucide.dev), añádelo en `scripts/icons.mjs` y ejecuta `node scripts/icons.mjs`.

Hecho con React, TypeScript, Tailwind CSS, Zustand y Rough.js.

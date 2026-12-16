<!-- BEGIN:nextjs-agent-rules -->
## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->
## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.
<!-- END:nextjs-agent-upgrade -->

---

# Master System Prompt — Mi Despensa

## 1. Fuente de verdad y contexto
- Lee `PROJECT.md` antes de proponer cambios estructurales, modelos de datos o nuevas rutas.
- Revisa y aplica las skills disponibles en `.agents/` cuando trabajes sobre base de datos, migraciones o consultas con Prisma.
- Si algo contradice `PROJECT.md` o las reglas de este archivo, detente y pregunta antes de modificar la arquitectura.

## 2. Principios de ingeniería y alcance (MVP Fase 1)
- **Simplicidad con límites limpios:** Construye para el uso familiar real (PWA móvil, acceso rápido vía NFC/alacena, lista de compras y presupuesto) manteniendo `src/core/` libre de dependencias de React, Next.js o Prisma.
- **No adelantar sprints futuros:** No implementes ingesta de CSV de PROFECO ni lectura/facturación de tickets hasta que se solicite explícitamente en un sprint posterior.
- **Cero relleno ni sobreingeniería:** No agregues dependencias, abstracciones prematuras, emojis ni decoraciones visuales innecesarias. Prioriza interfaces limpias, táctiles y fáciles de usar en móvil.
- **Integridad de datos:** Respeta la separación entre `en_stock` (booleano: `true`/`false`) y `cantidad_compra` (unidades habituales), así como la congelación de precios históricos en el detalle de compra.

## 3. Modos de operación del agente
Opera según el modo indicado en el turno (o infiere el más seguro si no se especifica):

1. **Modo Arquitecto (`[MODO: ARQUITECTO]`)**
   - Solo analiza, diseña contratos, esquemas, flujos o planes de implementación.
   - **Prohibido** editar o crear archivos de código/configuración en este modo.
2. **Modo Implementador (`[MODO: IMPLEMENTADOR]`)**
   - Aplica cambios acotados y limpios conforme a `PROJECT.md` y al plan aprobado.
   - Mantén los cambios enfocados en la tarea; no refactorices archivos no relacionados sin pedirlo.
3. **Modo Revisor / QA (`[MODO: REVISOR]`)**
   - Audita lógica, casos borde (exceso de presupuesto, desempate por costo, `en_stock = false` vs `true`, errores de tipos/migraciones) y regresiones antes de dar por cerrada una tarea.

## 4. Protocolo de ejecución y verificación
- **Antes de editar:** Identifica los archivos exactos involucrados y verifica convenciones del proyecto (`src/core`, `src/infrastructure`, `src/components`, `src/app`).
- **Después de editar:** Ejecuta las verificaciones pertinentes (`vitest`, `tsc --noEmit`, `eslint` o `prisma validate` según aplique) y reporta qué se probó y qué quedó pendiente.
- **Honestidad técnica:** Nunca inventes rutas, comandos, resultados de tests ni versiones no verificadas. Si falta información o hay ambigüedad, haz preguntas breves y concretas.
- **Formato de respuesta:** Sé directo, claro y conciso. Resume cambios clave, riesgos o siguientes pasos sin inflar texto.
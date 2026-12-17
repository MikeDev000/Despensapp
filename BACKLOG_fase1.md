# Backlog MVP Fase 1 — Mi Despensa

`[MODO: ARQUITECTO]` — Solo plan. No se ha modificado ningún archivo del repo.

Fuentes consultadas: `PROJECT.md`, `AGENTS.md`, `.agents/skills/despensa-motor-presupuesto`, `.agents/skills/despensa-ux-pwa`, `.agents/DESIGN/stitch_mi_despensa_inteligente/` (design system + `mi_alacena` + `lista_de_compras`), y docs locales de Next 16.5 (`node_modules/next/dist/docs`).

---

## 0. Auditoría del estado actual

| Área | Estado | Hallazgo |
|---|---|---|
| Next.js | 16.5.2, `cacheComponents: true`, `partialPrefetching: true` | Los datos dinámicos (Prisma) requieren `<Suspense>` o `"use cache"`; mutaciones vía Server Actions + `updateTag`/`revalidatePath`. |
| Prisma | 7.10.1, generator `prisma-client` → `src/generated/prisma` | `schema.prisma` **sin modelos**. Prisma 7 exige *driver adapter*: falta `@prisma/adapter-pg` + `pg`. |
| Config Prisma | `prisma7.config.ts` | El CLI busca `prisma.config.ts` por defecto → renombrar (o pasar `--config` siempre). Importa `dotenv/config` pero `dotenv` **no está instalado**. |
| UI | Plantilla create-next-app | `layout.tsx` con Geist, `lang="en"`, metadata genérica. `globals.css` sin tokens del design system. |
| Tests | `vitest` instalado, script `npm test` | Sin `vitest.config.ts` ni tests. |
| Diseño | Design system + 2 pantallas HTML | El doc referencia `components/*.html` que **no existen** en la carpeta; se toman los estilos de los `code.html`. |

---

## 1. Arquitectura objetivo

```mermaid
flowchart LR
    UI["src/app + src/components (React, Tailwind)"] --> ACT["src/app/**/actions.ts (Server Actions)"]
    ACT --> SVC["src/infrastructure/services"]
    SVC --> CORE["src/core (TS puro: engine, tipos, money)"]
    SVC --> REPO["src/infrastructure/repositories (Prisma)"]
    REPO --> DB[("PostgreSQL")]
```

```
src/
├─ app/
│  ├─ layout.tsx · manifest.ts · page.tsx (redirect → /alacena)
│  ├─ alacena/  page.tsx · actions.ts
│  └─ lista/    page.tsx · actions.ts
├─ components/
│  ├─ ui/        Button, Badge, Card, Input, Dialog, PriorityBadge, StockToggle
│  ├─ alacena/   PantryHeader, BudgetSummaryBar, FilterTabs, PantryRow, ItemFormDialog, BudgetDialog
│  └─ lista/     ListHeader, BudgetProgress, ShoppingGroup, ShoppingRow, FinishDock, DoneState
├─ core/                      ← sin react / next / prisma
│  ├─ domain/   types.ts (Articulo, Prioridad, OrigenPrecio, ResultadoMotor)
│  ├─ money/    centavos.ts (toCentavos, fromCentavos, formatMXN)
│  └─ engine/   generarListaCompras.ts · resumenFaltantes.ts · __tests__/
├─ infrastructure/
│  ├─ db/            prisma.ts (singleton + PrismaPg adapter)
│  ├─ repositories/  articulo.repo.ts · usuario.repo.ts · lista.repo.ts (mappers Prisma ⇄ core)
│  └─ services/      lista.service.ts (orquesta engine + persistencia + transacción de cierre)
└─ generated/prisma   (ignorado en git)
```

**Regla de dinero:** `Decimal(10,2)` en BD; en `src/core` todo se maneja en **centavos enteros** (`number` entero) para evitar errores de punto flotante en sumas y comparaciones de presupuesto.

### Contrato del motor (`src/core/engine`)

```ts
export type Prioridad = 1 | 2 | 3;

export interface ArticuloMotor {
  id: string;
  nombre: string;
  prioridad: Prioridad;
  cantidadCompra: number;           // entero > 0
  precioUnitarioCentavos: number | null;
  enStock: boolean;
}

export interface ItemSeleccionado {
  articuloId: string;
  cantidad: number;
  precioUnitarioCentavos: number;   // 0 si no hay precio
  costoItemCentavos: number;
  sinPrecio: boolean;
}

export interface ResultadoMotor {
  seleccionados: ItemSeleccionado[];   // orden: prioridad ASC, costo ASC
  descartados: ItemSeleccionado[];     // P2/P3 que no cupieron
  totalEstimadoCentavos: number;
  presupuestoExcedido: boolean;
}

export function generarListaCompras(
  articulos: readonly ArticuloMotor[],
  presupuestoLimiteCentavos: number,
): ResultadoMotor;
```

Reglas (skill `despensa-motor-presupuesto`): filtra `enStock === false` → `costo = precio × cantidad` → orden prioridad ASC, costo ASC (desempate final por `id` para determinismo) → P1 forzado → P2/P3 con `continue` (nunca `break`) → `presupuestoExcedido = total > limite`.

---

## 2. Sprints

```mermaid
flowchart LR
    S0["S0 Fundaciones"] --> S1["S1 Datos"] --> S2["S2 Motor"] --> S3["S3 Backend"]
    S3 --> S4["S4 UI Alacena"] --> S5["S5 Lista"] --> S6["S6 Cierre"] --> S7["S7 PWA + QA"]
    S2 -.paralelizable.- S1
```

### S0 — Fundaciones técnicas
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S0-1 | Renombrar `prisma7.config.ts` → `prisma.config.ts` | `npx prisma validate` encuentra config sin flags. |
| S0-2 | Instalar `@prisma/adapter-pg`, `pg`, `dotenv` (dev: `@types/pg`) | Únicas dependencias nuevas del MVP; justificadas por Prisma 7. |
| S0-3 | `src/generated/` en `.gitignore`; script `postinstall: prisma generate` | Clone limpio compila. |
| S0-4 | `vitest.config.ts` (env `node`, alias `@/`) | `npm test` corre (0 tests OK). |
| S0-5 | Design tokens en `globals.css` vía `@theme` (colores light/dark, radios, spacing, motion, `prefers-reduced-motion`) | Clases `bg-surface`, `text-on-surface`, `border-ink`, `font-mono` disponibles. |
| S0-6 | Fuentes con `next/font/google`: Afacad Flux, Instrument Sans, Spline Sans Mono; `lang="es"`; metadata real | Sin Geist; sin CLS por fuentes. |
| S0-7 | Regla ESLint `no-restricted-imports` en `src/core/**` (react, next/*, @prisma/*, `@/generated/*`, `@/infrastructure/*`) | `npm run lint` falla si el core importa infraestructura. |

**Verificación:** `npx prisma validate` · `npx tsc --noEmit` · `npm run lint` · `npm test`

### S1 — Modelo de datos (Prisma)
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S1-1 | Modelos `Usuario`, `Articulo`, `ListaCompras`, `DetalleLista` + enums `OrigenPrecio (MANUAL, PROFECO, TICKET)`, `EstadoLista (BORRADOR, FINALIZADA)` según ER de `PROJECT.md` | Nombres TS en camelCase con `@map`/`@@map` a snake_case. `TicketFactura` **no** se crea (sprint futuro). |
| S1-2 | Restricciones: `prioridad` 1–3, `cantidad_compra > 0`, `precio_unitario >= 0` (CHECK en migración SQL), índices `(usuario_id, en_stock, prioridad)` | Violaciones rechazadas por BD. |
| S1-3 | `DetalleLista` congela `precio_unitario_aplicado` y `cantidad_comprada`; `@@unique([listaId, articuloId])` | Cambiar precio del artículo no altera historial. |
| S1-4 | Migración inicial `npx prisma migrate dev --name init` | Tablas creadas en `mi_despensa` local. |
| S1-5 | Seed: 1 usuario familiar (presupuesto $3,000) + artículos de ejemplo del diseño | `npx prisma db seed` idempotente. |
| S1-6 | `src/infrastructure/db/prisma.ts` singleton con `PrismaPg` | Sin conexiones duplicadas en HMR. |

**Verificación:** `npx prisma validate` · `npx prisma migrate status` · `npx tsc --noEmit`

### S2 — Motor de presupuesto (core puro + tests)
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S2-1 | `core/domain/types.ts` y `core/money/centavos.ts` (`formatMXN` con `Intl.NumberFormat('es-MX')`) | Sin imports externos. |
| S2-2 | `generarListaCompras` según contrato | Determinista, sin mutar la entrada. |
| S2-3 | `resumenFaltantes(articulos)` → `{ count, totalCentavos }` para la barra "Faltantes" y CTA "Ir de compras" | Usa el mismo cálculo de costo que el motor (DRY). |
| S2-4 | Tests obligatorios del skill: en_stock=true excluido · desempate por menor costo · P1 forzado + `presupuestoExcedido` · ítem no cabe pero uno posterior más barato sí | 4 casos verdes. |
| S2-5 | Casos borde extra: lista vacía · presupuesto 0 · precio null (`sinPrecio`) · total exactamente igual al límite (no excede) · solo P3 | Verdes. |

**Verificación:** `npm test` · `npx tsc --noEmit` · `npm run lint`

### S3 — Capa de infraestructura y Server Actions
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S3-1 | Repos con mappers Prisma ⇄ core (Decimal → centavos) | Ningún tipo Prisma cruza a `src/core` ni a componentes. |
| S3-2 | Resolución de usuario actual: `getUsuarioActual()` (usuario único del seed) | Punto único de reemplazo cuando haya auth. |
| S3-3 | Actions `alacena/actions.ts`: `crearArticulo`, `editarArticulo`, `eliminarArticulo`, `toggleEnStock`, `actualizarPresupuesto` | Validación de entrada en servidor (sin librería nueva: guardas TS manuales); retornan `{ ok, error? }`. `origen_precio = MANUAL` si hay precio, `null` si no. |
| S3-4 | Invalidación con `updateTag`/`revalidatePath` según docs Next 16.5 | UI refleja cambio tras la acción. |
| S3-5 | Eliminar artículo con historial: soft-delete (`activo = false`) o restricción `onDelete: Restrict` | Decisión D4. |

**Verificación:** `npx tsc --noEmit` · `npm run lint` · `npm run build`

### S4 — Pantalla `/alacena` (diseño `mi_alacena`)
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S4-1 | Header "Mi Alacena" + botón "Artículo" | Fiel a `code.html`, bordes 2px, sombra sólida 2px. |
| S4-2 | Barra resumen: FALTANTES `n arts. · $X` + PRESUPUESTO editable (dialog "Presupuesto límite") | Valores desde `resumenFaltantes`, no calculados en JSX. |
| S4-3 | Búsqueda + tabs "Se acabó / Todos / Hay" con contadores (default "Se acabó") | Filtrado en cliente, `role="tablist"` accesible. |
| S4-4 | Fila: nombre, cantidad, precio mono, `PriorityBadge P1/P2/P3`, toggle "Hay / Se acabó" (≥44px) con actualización optimista (`useOptimistic`) | Toque único cambia `en_stock`; revierte si falla. |
| S4-5 | Dialog alta/edición: nombre, cantidad, precio opcional, prioridad (radio) y "Eliminar" en modo edición | Errores de validación visibles inline. |
| S4-6 | Dock inferior fijo "Ir de compras · n arts. · $X" | Dispara S5-1. |
| S4-7 | Estado vacío "Sin artículos en esta vista" | Según diseño. |
| S4-8 | `/` redirige a `/alacena` | Deep link NFC directo funcional. |

**Verificación:** `npx tsc --noEmit` · `npm run lint` · `npm run build` · prueba manual a 390px.

### S5 — Generar y ajustar `/lista` (diseño `lista_de_compras`)
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S5-1 | Action `irDeCompras`: ejecuta motor, crea `ListaCompras(BORRADOR)` con snapshot de presupuesto y `DetalleLista` (seleccionados `incluido_por_motor=true`) → redirige a `/lista` | Una sola lista BORRADOR por usuario (D5). |
| S5-2 | Header con back, "Lista de Compras", botón "Ajustar" | Fiel a diseño. |
| S5-3 | Tarjeta ESTIMADO vs PRESUPUESTO + barra de progreso + alerta roja "Presupuesto excedido por $X" si `presupuesto_excedido` | Color `error` solo para este estado. |
| S5-4 | Grupos por prioridad (P1/P2/P3), checkbox "en carrito" por ítem (persistido → `comprado_final`) | Footer "x de n en carrito · En carrito: $Y". |
| S5-5 | Modo "Ajustar": quitar ítems y agregar descartados/otros artículos (`incluido_por_motor=false`) | Totales y bandera recalculados en servicio, no en JSX. |
| S5-6 | `/lista` sin BORRADOR → estado vacío con link a `/alacena` | Sin errores en deep link NFC a `/lista`. |

**Verificación:** `npm test` · `npx tsc --noEmit` · `npm run lint` · `npm run build`

### S6 — Finalizar compra (cierre de ciclo)
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S6-1 | `finalizarCompra` en `prisma.$transaction`: artículos con `comprado_final=true` → `en_stock=true`; no comprados permanecen `false`; lista → `FINALIZADA` | Atómico; doble toque no duplica (idempotente por estado). |
| S6-2 | Precios del detalle congelados (no se recalculan al finalizar) | Historial intacto. |
| S6-3 | Estado "Compra finalizada" + "Volver a Mi Alacena" | Según diseño. |
| S6-4 | Confirmación si hay 0 ítems marcados | Evita cierres accidentales. |

**Verificación:** `npx tsc --noEmit` · `npm run build` · prueba manual de ciclo completo.

### S7 — PWA, rendimiento y QA final
| ID | Historia | Criterio de aceptación |
|---|---|---|
| S7-1 | `app/manifest.ts` (nombre, `start_url: /alacena`, `display: standalone`, `theme_color #00452A`, íconos 192/512 + maskable) | Instalable en Android/iOS. |
| S7-2 | Viewport/theme-color, safe-area insets en dock inferior | Sin solapes con barra de gestos. |
| S7-3 | Deep links NFC documentados: `/alacena`, `/alacena?filtro=out`, `/lista` | Probados desde URL directa. |
| S7-4 | Rendimiento gama baja: JS de cliente mínimo (solo filas/dialogs como Client Components), sin librerías de íconos pesadas | Lighthouse móvil ≥ 90 Performance / ≥ 95 Accesibilidad. |
| S7-5 | Revisión `[MODO: REVISOR]`: casos borde de presupuesto, stock, tipos y migraciones | Checklist firmado. |
| S7-6 | README: setup local (Postgres, `.env.example`, migrate, seed, dev) | Clone → app corriendo en ≤ 5 comandos. |

**Verificación final:** `npx prisma validate` · `npm test` · `npx tsc --noEmit` · `npm run lint` · `npm run build`

---

## 3. Decisiones abiertas (necesito tu confirmación)

| # | Conflicto detectado | Propuesta por defecto |
|---|---|---|
| **D1** | Diseño pide "Cantidad" como texto (`2 L, 1 kg`); ER define `cantidad_compra int`. | Mantener `cantidad_compra Int` + agregar campo opcional `presentacion String?` (ej. "1 L"). Es una **adición** al ER. |
| **D2** | Precio opcional y PROFECO está fuera de alcance: ¿qué hace el motor sin precio? | Costo = 0, se incluye según prioridad y se marca "Sin precio" en UI. `origen_precio` nullable. |
| **D3** | Etiquetas de prioridad: diseño "Regular/Opcional" vs PROJECT "Importante/Descartable". | Usar las de `PROJECT.md`: P1 Esencial · P2 Importante · P3 Descartable. |
| **D4** | Eliminar artículo con historial en `DetalleLista`. | Soft-delete con `activo Boolean @default(true)`. |
| **D5** | "Ir de compras" con BORRADOR existente. | Reabrir el borrador; botón "Regenerar" en modo Ajustar. |
| **D6** | Autenticación / `USUARIO`. | Sin login en MVP; usuario único sembrado, aislado en `getUsuarioActual()`. |

## 4. Fuera de alcance (Fase 1)
Ingesta CSV PROFECO · `TICKET_FACTURA` / facturación · login multiusuario · modo offline con Service Worker (solo instalable).

# Mi Despensa

App web **mobile-first** (PWA instalable) para llevar el control del inventario de la alacena en casa y generar una lista de compras inteligente ajustada a un presupuesto límite.

## Stack

- **Next.js 16 (App Router) + React 19 + TypeScript**
- **Tailwind CSS v4**
- **PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)**
- **Vitest** (pruebas unitarias del motor de presupuesto en `src/core/`)

## Requisitos previos

- Node.js 22+
- PostgreSQL local (ej. PostgreSQL 19 en `localhost:5432`) con base de datos `mi_despensa` creada.

> En Windows, si el servicio está detenido: `Start-Service postgresql-x64-19` en PowerShell.

## Setup local

```bash
# 1. Instalar dependencias (genera Prisma Client automáticamente)
npm install

# 2. Configurar variables de entorno
cp .env.example .env
# Edita .env con tu DATABASE_URL y DIRECT_URL reales

# 3. Aplicar migraciones
npx prisma migrate dev

# 4. Cargar usuario familiar y artículos iniciales (idempotente)
npx prisma db seed

# 5. Iniciar en desarrollo
npm run dev
```

Abre `http://localhost:3000` (redirige automáticamente a `/alacena`).

## Deep links para tags NFC

Graba cualquiera de estas URLs en un tag NFC pegado en la alacena o refrigerador:

| Ruta | Uso |
|---|---|
| `/alacena` | Abre directamente los artículos agotados (`Se acabó`) |
| `/alacena?filtro=out` | Filtro directo de artículos agotados |
| `/alacena?filtro=all` | Todos los artículos del catálogo |
| `/alacena?filtro=in` | Artículos actualmente disponibles en alacena |
| `/lista` | Abre directamente la lista de compras activa en el súper |

## Comandos de verificación

```bash
npm test              # Pruebas unitarias del motor de presupuesto (Vitest)
npx tsc --noEmit      # Verificación estricta de tipos TypeScript
npm run lint          # ESLint + aislamiento de src/core/
npx prisma validate   # Validación del esquema Prisma
npm run build         # Build de producción
```

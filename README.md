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

## Uso sin conexión (PWA Offline)

El Service Worker (`public/sw.js`) se registra automáticamente en producción (`npm run build && npm run start`).

- **Qué funciona sin conexión:**
  - Abrir `/alacena` y `/lista` con los últimos datos descargados (guardados en IndexedDB).
  - Marcar o desmarcar `Hay` / `Se acabó` en la alacena.
  - Marcar o desmarcar artículos en el carrito de la lista de compras.
  - Pulsar **Finalizar compra** (se encola al final y se ejecuta al reconectar).
- **Qué requiere conexión:**
  - Generar o regenerar la lista (`Ir de compras`, `Ajustar`, `Agregar` / `Quitar`), dar de alta/editar/eliminar artículos y cambiar el presupuesto. Esos botones se deshabilitan automáticamente sin red.
- **Sincronización automática:**
  - Los toques offline se guardan y compactan en IndexedDB. Al recuperar conexión (o volver a abrir la app con red), se envían en orden al servidor y la vista se refresca sola.
- **Actualizar versión del Service Worker:**
  - Cuando exista una nueva versión desplegada, aparecerá un aviso **Nueva versión disponible** con el botón **Actualizar**. Para forzar limpieza manual en desarrollo/pruebas: DevTools → *Application* → *Service Workers* → *Unregister* y recargar.

## Autenticación y Multi-tenancy (Fase 2)

- **Métodos de acceso (`/login`):**
  - **Google OAuth** (principal, 1 toque; en el primer ingreso solicita en `/bienvenida` el **Nombre de la casa**).
  - **Correo o usuario + contraseña** (sin verificación obligatoria de correo en el MVP; incluye **Nombre de la casa** obligatorio al crear cuenta).
- **Sesión persistente ("Recordar sesión") optimizada para Neon:**
  - Duración de 90 días con renovación en BD solo cada 7 días (`updateAge`) y `cookieCache` firmado de 30 minutos para evitar consultas repetidas a Neon en cada navegación o escaneo NFC.
- **Variables de entorno de Auth (`.env`):**
  - `BETTER_AUTH_SECRET` (mínimo 32 caracteres) y `BETTER_AUTH_URL` (ej. `http://localhost:3000`).
  - `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` (Callback URL en Google Cloud Console: `<BETTER_AUTH_URL>/api/auth/callback/google`).
- **Reclamar datos de `seed` en DEV (opcional):**
  ```bash
  npx tsx --env-file=.env prisma/claim-dev-user.ts tu-correo@ejemplo.com
  ```

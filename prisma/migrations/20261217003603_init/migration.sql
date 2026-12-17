-- CreateEnum
CREATE TYPE "OrigenPrecio" AS ENUM ('MANUAL', 'PROFECO', 'TICKET');

-- CreateEnum
CREATE TYPE "EstadoLista" AS ENUM ('BORRADOR', 'FINALIZADA');

-- CreateTable
CREATE TABLE "usuario" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "presupuesto_limite" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "articulo" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "prioridad" INTEGER NOT NULL,
    "cantidad_compra" INTEGER NOT NULL DEFAULT 1,
    "presentacion" TEXT,
    "precio_unitario" DECIMAL(10,2),
    "origen_precio" "OrigenPrecio",
    "en_stock" BOOLEAN NOT NULL DEFAULT true,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "articulo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lista_compras" (
    "id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,
    "presupuesto_snapshot" DECIMAL(10,2) NOT NULL,
    "total_estimado" DECIMAL(10,2) NOT NULL,
    "presupuesto_excedido" BOOLEAN NOT NULL DEFAULT false,
    "estado" "EstadoLista" NOT NULL DEFAULT 'BORRADOR',
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lista_compras_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "detalle_lista" (
    "id" UUID NOT NULL,
    "lista_id" UUID NOT NULL,
    "articulo_id" UUID NOT NULL,
    "cantidad_comprada" INTEGER NOT NULL,
    "precio_unitario_aplicado" DECIMAL(10,2) NOT NULL,
    "incluido_por_motor" BOOLEAN NOT NULL DEFAULT true,
    "comprado_final" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "detalle_lista_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "articulo_usuario_id_en_stock_prioridad_idx" ON "articulo"("usuario_id", "en_stock", "prioridad");

-- CreateIndex
CREATE INDEX "articulo_usuario_id_activo_idx" ON "articulo"("usuario_id", "activo");

-- CreateIndex
CREATE INDEX "lista_compras_usuario_id_estado_idx" ON "lista_compras"("usuario_id", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "detalle_lista_lista_id_articulo_id_key" ON "detalle_lista"("lista_id", "articulo_id");

-- AddForeignKey
ALTER TABLE "articulo" ADD CONSTRAINT "articulo_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lista_compras" ADD CONSTRAINT "lista_compras_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detalle_lista" ADD CONSTRAINT "detalle_lista_lista_id_fkey" FOREIGN KEY ("lista_id") REFERENCES "lista_compras"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "detalle_lista" ADD CONSTRAINT "detalle_lista_articulo_id_fkey" FOREIGN KEY ("articulo_id") REFERENCES "articulo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- AddCheckConstraints
ALTER TABLE "usuario" ADD CONSTRAINT "usuario_presupuesto_limite_check" CHECK ("presupuesto_limite" >= 0);
ALTER TABLE "articulo" ADD CONSTRAINT "articulo_prioridad_check" CHECK ("prioridad" BETWEEN 1 AND 3);
ALTER TABLE "articulo" ADD CONSTRAINT "articulo_cantidad_compra_check" CHECK ("cantidad_compra" > 0);
ALTER TABLE "articulo" ADD CONSTRAINT "articulo_precio_unitario_check" CHECK ("precio_unitario" IS NULL OR "precio_unitario" >= 0);
ALTER TABLE "lista_compras" ADD CONSTRAINT "lista_compras_presupuesto_snapshot_check" CHECK ("presupuesto_snapshot" >= 0);
ALTER TABLE "lista_compras" ADD CONSTRAINT "lista_compras_total_estimado_check" CHECK ("total_estimado" >= 0);
ALTER TABLE "detalle_lista" ADD CONSTRAINT "detalle_lista_cantidad_comprada_check" CHECK ("cantidad_comprada" > 0);
ALTER TABLE "detalle_lista" ADD CONSTRAINT "detalle_lista_precio_unitario_aplicado_check" CHECK ("precio_unitario_aplicado" >= 0);

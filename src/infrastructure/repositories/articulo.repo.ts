import type { Articulo, OrigenPrecio, Prioridad } from "@/core/domain/types";
import { centavosADecimalString, toCentavos } from "@/core/money/centavos";
import type { Articulo as PrismaArticulo } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/db/prisma";

function toPrioridad(value: number): Prioridad {
  if (value === 1 || value === 2 || value === 3) {
    return value;
  }
  return 2;
}

export function mapArticulo(row: PrismaArticulo): Articulo {
  return {
    id: row.id,
    usuarioId: row.usuarioId,
    nombre: row.nombre,
    prioridad: toPrioridad(row.prioridad),
    cantidadCompra: row.cantidadCompra,
    presentacion: row.presentacion,
    precioUnitarioCentavos:
      row.precioUnitario !== null
        ? toCentavos(row.precioUnitario.toString())
        : null,
    origenPrecio: row.origenPrecio as OrigenPrecio | null,
    enStock: row.enStock,
    activo: row.activo,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export interface CrearArticuloInput {
  usuarioId: string;
  nombre: string;
  prioridad: Prioridad;
  cantidadCompra: number;
  presentacion: string | null;
  precioUnitarioCentavos: number | null;
  origenPrecio: OrigenPrecio | null;
  enStock?: boolean;
}

export interface ActualizarArticuloInput {
  nombre: string;
  prioridad: Prioridad;
  cantidadCompra: number;
  presentacion: string | null;
  precioUnitarioCentavos: number | null;
  origenPrecio: OrigenPrecio | null;
}

export async function listarArticulosActivos(
  usuarioId: string,
): Promise<Articulo[]> {
  const rows = await prisma.articulo.findMany({
    where: {
      usuarioId,
      activo: true,
    },
    orderBy: [{ prioridad: "asc" }, { nombre: "asc" }],
  });

  return rows.map(mapArticulo);
}

export async function obtenerArticuloActivoPorId(
  id: string,
  usuarioId: string,
): Promise<Articulo | null> {
  const row = await prisma.articulo.findFirst({
    where: { id, usuarioId, activo: true },
  });

  return row ? mapArticulo(row) : null;
}

export async function crearArticuloRepo(
  input: CrearArticuloInput,
): Promise<Articulo> {
  const row = await prisma.articulo.create({
    data: {
      usuarioId: input.usuarioId,
      nombre: input.nombre,
      prioridad: input.prioridad,
      cantidadCompra: input.cantidadCompra,
      presentacion: input.presentacion,
      precioUnitario:
        input.precioUnitarioCentavos !== null
          ? centavosADecimalString(input.precioUnitarioCentavos)
          : null,
      origenPrecio: input.origenPrecio,
      enStock: input.enStock ?? false,
      activo: true,
    },
  });

  return mapArticulo(row);
}

export async function actualizarArticuloRepo(
  id: string,
  usuarioId: string,
  input: ActualizarArticuloInput,
): Promise<Articulo | null> {
  const existing = await prisma.articulo.findFirst({
    where: { id, usuarioId, activo: true },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  const row = await prisma.articulo.update({
    where: { id },
    data: {
      nombre: input.nombre,
      prioridad: input.prioridad,
      cantidadCompra: input.cantidadCompra,
      presentacion: input.presentacion,
      precioUnitario:
        input.precioUnitarioCentavos !== null
          ? centavosADecimalString(input.precioUnitarioCentavos)
          : null,
      origenPrecio: input.origenPrecio,
    },
  });

  return mapArticulo(row);
}

export async function actualizarEnStockRepo(
  id: string,
  usuarioId: string,
  enStock: boolean,
): Promise<Articulo | null> {
  const existing = await prisma.articulo.findFirst({
    where: { id, usuarioId, activo: true },
    select: { id: true },
  });

  if (!existing) {
    return null;
  }

  const row = await prisma.articulo.update({
    where: { id },
    data: { enStock },
  });

  return mapArticulo(row);
}

export async function desactivarArticuloRepo(
  id: string,
  usuarioId: string,
): Promise<boolean> {
  const result = await prisma.articulo.updateMany({
    where: { id, usuarioId, activo: true },
    data: { activo: false },
  });

  return result.count > 0;
}

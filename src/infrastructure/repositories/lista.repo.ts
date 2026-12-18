import type {
  DetalleListaItem,
  EstadoLista,
  ItemSeleccionado,
  ListaComprasDetalle,
  Prioridad,
} from "@/core/domain/types";
import { centavosADecimalString, toCentavos } from "@/core/money/centavos";
import {
  EstadoLista as PrismaEstadoLista,
  type Prisma,
} from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/db/prisma";

const listaConDetallesInclude = {
  detalles: {
    include: {
      articulo: {
        select: {
          nombre: true,
          prioridad: true,
          presentacion: true,
        },
      },
    },
  },
} satisfies Prisma.ListaComprasInclude;

type ListaConDetallesRow = Prisma.ListaComprasGetPayload<{
  include: typeof listaConDetallesInclude;
}>;

function toPrioridad(value: number): Prioridad {
  if (value === 1 || value === 2 || value === 3) {
    return value;
  }
  return 2;
}

function mapLista(row: ListaConDetallesRow): ListaComprasDetalle {
  const detalles: DetalleListaItem[] = row.detalles
    .map((d) => {
      const precioUnitarioAplicadoCentavos = toCentavos(
        d.precioUnitarioAplicado.toString(),
      );
      return {
        id: d.id,
        listaId: d.listaId,
        articuloId: d.articuloId,
        nombre: d.articulo.nombre,
        prioridad: toPrioridad(d.articulo.prioridad),
        presentacion: d.articulo.presentacion,
        cantidadComprada: d.cantidadComprada,
        precioUnitarioAplicadoCentavos,
        costoItemCentavos: precioUnitarioAplicadoCentavos * d.cantidadComprada,
        incluidoPorMotor: d.incluidoPorMotor,
        compradoFinal: d.compradoFinal,
      };
    })
    .sort((a, b) => {
      if (a.prioridad !== b.prioridad) {
        return a.prioridad - b.prioridad;
      }
      if (a.costoItemCentavos !== b.costoItemCentavos) {
        return a.costoItemCentavos - b.costoItemCentavos;
      }
      return a.nombre.localeCompare(b.nombre, "es");
    });

  return {
    id: row.id,
    usuarioId: row.usuarioId,
    presupuestoSnapshotCentavos: toCentavos(
      row.presupuestoSnapshot.toString(),
    ),
    totalEstimadoCentavos: toCentavos(row.totalEstimado.toString()),
    presupuestoExcedido: row.presupuestoExcedido,
    estado: row.estado as EstadoLista,
    fechaCreacion: row.fechaCreacion.toISOString(),
    detalles,
  };
}

export async function obtenerListaBorradorRepo(
  usuarioId: string,
): Promise<ListaComprasDetalle | null> {
  const row = await prisma.listaCompras.findFirst({
    where: {
      usuarioId,
      estado: PrismaEstadoLista.BORRADOR,
    },
    orderBy: { fechaCreacion: "desc" },
    include: listaConDetallesInclude,
  });

  return row ? mapLista(row) : null;
}

export interface ResumenBorrador {
  listaId: string;
  enCarrito: number;
  pendientes: number;
}

export async function contarCompradosEnBorradorRepo(
  usuarioId: string,
): Promise<ResumenBorrador | null> {
  const borrador = await prisma.listaCompras.findFirst({
    where: {
      usuarioId,
      estado: PrismaEstadoLista.BORRADOR,
    },
    orderBy: { fechaCreacion: "desc" },
    select: { id: true },
  });

  if (!borrador) {
    return null;
  }

  const [enCarrito, pendientes] = await Promise.all([
    prisma.detalleLista.count({
      where: { listaId: borrador.id, compradoFinal: true },
    }),
    prisma.detalleLista.count({
      where: { listaId: borrador.id, compradoFinal: false },
    }),
  ]);

  return {
    listaId: borrador.id,
    enCarrito,
    pendientes,
  };
}

export async function reemplazarListaBorradorRepo(input: {
  usuarioId: string;
  presupuestoSnapshotCentavos: number;
  totalEstimadoCentavos: number;
  presupuestoExcedido: boolean;
  items: readonly ItemSeleccionado[];
  conservarComprados?: boolean;
}): Promise<ListaComprasDetalle> {
  const created = await prisma.$transaction(async (tx) => {
    let compradosPrevios = new Set<string>();

    if (input.conservarComprados) {
      const previos = await tx.detalleLista.findMany({
        where: {
          compradoFinal: true,
          lista: {
            usuarioId: input.usuarioId,
            estado: PrismaEstadoLista.BORRADOR,
          },
        },
        select: { articuloId: true },
      });
      compradosPrevios = new Set(previos.map((p) => p.articuloId));
    }

    await tx.listaCompras.deleteMany({
      where: {
        usuarioId: input.usuarioId,
        estado: PrismaEstadoLista.BORRADOR,
      },
    });

    return tx.listaCompras.create({
      data: {
        usuarioId: input.usuarioId,
        presupuestoSnapshot: centavosADecimalString(
          input.presupuestoSnapshotCentavos,
        ),
        totalEstimado: centavosADecimalString(input.totalEstimadoCentavos),
        presupuestoExcedido: input.presupuestoExcedido,
        estado: PrismaEstadoLista.BORRADOR,
        detalles: {
          create: input.items.map((item) => ({
            articuloId: item.articuloId,
            cantidadComprada: item.cantidad,
            precioUnitarioAplicado: centavosADecimalString(
              item.precioUnitarioCentavos,
            ),
            incluidoPorMotor: true,
            compradoFinal: compradosPrevios.has(item.articuloId),
          })),
        },
      },
      include: listaConDetallesInclude,
    });
  });

  return mapLista(created);
}

async function recalcularTotalesListaTx(
  tx: Prisma.TransactionClient,
  listaId: string,
  presupuestoSnapshotCentavos: number,
): Promise<void> {
  const detalles = await tx.detalleLista.findMany({
    where: { listaId },
    select: {
      cantidadComprada: true,
      precioUnitarioAplicado: true,
    },
  });

  const totalEstimadoCentavos = detalles.reduce((acc, d) => {
    return acc + toCentavos(d.precioUnitarioAplicado.toString()) * d.cantidadComprada;
  }, 0);

  await tx.listaCompras.update({
    where: { id: listaId },
    data: {
      totalEstimado: centavosADecimalString(totalEstimadoCentavos),
      presupuestoExcedido: totalEstimadoCentavos > presupuestoSnapshotCentavos,
    },
  });
}

export async function toggleCompradoDetalleRepo(
  listaId: string,
  detalleId: string,
  usuarioId: string,
  compradoFinal: boolean,
): Promise<boolean> {
  const updated = await prisma.detalleLista.updateMany({
    where: {
      id: detalleId,
      listaId,
      lista: {
        usuarioId,
        estado: PrismaEstadoLista.BORRADOR,
      },
    },
    data: { compradoFinal },
  });

  return updated.count > 0;
}

export async function quitarDetalleDeListaRepo(
  listaId: string,
  detalleId: string,
  usuarioId: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const lista = await tx.listaCompras.findFirst({
      where: {
        id: listaId,
        usuarioId,
        estado: PrismaEstadoLista.BORRADOR,
      },
      select: { id: true, presupuestoSnapshot: true },
    });

    if (!lista) {
      return false;
    }

    const deleted = await tx.detalleLista.deleteMany({
      where: { id: detalleId, listaId: lista.id },
    });

    if (deleted.count === 0) {
      return false;
    }

    await recalcularTotalesListaTx(
      tx,
      lista.id,
      toCentavos(lista.presupuestoSnapshot.toString()),
    );
    return true;
  });
}

export async function agregarArticuloAListaRepo(
  listaId: string,
  articuloId: string,
  usuarioId: string,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const [lista, articulo] = await Promise.all([
      tx.listaCompras.findFirst({
        where: {
          id: listaId,
          usuarioId,
          estado: PrismaEstadoLista.BORRADOR,
        },
        select: { id: true, presupuestoSnapshot: true },
      }),
      tx.articulo.findFirst({
        where: {
          id: articuloId,
          usuarioId,
          activo: true,
        },
        select: {
          id: true,
          cantidadCompra: true,
          precioUnitario: true,
        },
      }),
    ]);

    if (!lista || !articulo) {
      return false;
    }

    const precioCentavos =
      articulo.precioUnitario !== null
        ? toCentavos(articulo.precioUnitario.toString())
        : 0;

    await tx.detalleLista.upsert({
      where: {
        listaId_articuloId: {
          listaId: lista.id,
          articuloId: articulo.id,
        },
      },
      update: {},
      create: {
        listaId: lista.id,
        articuloId: articulo.id,
        cantidadComprada: articulo.cantidadCompra,
        precioUnitarioAplicado: centavosADecimalString(precioCentavos),
        incluidoPorMotor: false,
        compradoFinal: false,
      },
    });

    await recalcularTotalesListaTx(
      tx,
      lista.id,
      toCentavos(lista.presupuestoSnapshot.toString()),
    );
    return true;
  });
}

export async function finalizarListaTransaccionalRepo(
  listaId: string,
  usuarioId: string,
): Promise<{ finalizada: boolean; restockCount: number }> {
  return prisma.$transaction(async (tx) => {
    const lista = await tx.listaCompras.findFirst({
      where: {
        id: listaId,
        usuarioId,
      },
      include: {
        detalles: {
          select: {
            articuloId: true,
            compradoFinal: true,
          },
        },
      },
    });

    if (!lista) {
      return { finalizada: false, restockCount: 0 };
    }

    if (lista.estado === PrismaEstadoLista.FINALIZADA) {
      return { finalizada: true, restockCount: 0 };
    }

    const compradosIds = lista.detalles
      .filter((d) => d.compradoFinal)
      .map((d) => d.articuloId);

    if (compradosIds.length > 0) {
      await tx.articulo.updateMany({
        where: {
          id: { in: compradosIds },
          usuarioId,
        },
        data: { enStock: true },
      });
    }

    await tx.listaCompras.update({
      where: { id: lista.id },
      data: { estado: PrismaEstadoLista.FINALIZADA },
    });

    return { finalizada: true, restockCount: compradosIds.length };
  });
}

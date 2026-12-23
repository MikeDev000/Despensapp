import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";
import type { OperacionPendiente } from "@/core/offline/types";

function claveOperacion(op: OperacionPendiente): string {
  switch (op.tipo) {
    case "stock":
      return `stock:${op.usuarioId}:${op.articuloId}`;
    case "carrito":
      return `carrito:${op.usuarioId}:${op.listaId}:${op.detalleId}`;
    case "finalizar":
      return `finalizar:${op.usuarioId}:${op.listaId}`;
  }
}

export function compactarCola(
  ops: readonly OperacionPendiente[],
): OperacionPendiente[] {
  const ordenadas = [...ops].sort((a, b) => {
    if (a.creadaEn !== b.creadaEn) {
      return a.creadaEn - b.creadaEn;
    }
    return a.id.localeCompare(b.id);
  });

  const ultimasPorClave = new Map<string, OperacionPendiente>();
  for (const op of ordenadas) {
    ultimasPorClave.set(claveOperacion(op), op);
  }

  const regulares: OperacionPendiente[] = [];
  const cierres: OperacionPendiente[] = [];

  for (const op of ultimasPorClave.values()) {
    if (op.tipo === "finalizar") {
      cierres.push(op);
    } else {
      regulares.push(op);
    }
  }

  return [...regulares, ...cierres];
}

export function aplicarPendientesAlacena(
  articulos: readonly Articulo[],
  ops: readonly OperacionPendiente[],
  usuarioId?: string,
): Articulo[] {
  const filtradas = usuarioId
    ? ops.filter((op) => op.usuarioId === usuarioId)
    : ops;

  const stockMap = new Map<string, boolean>();
  for (const op of compactarCola(filtradas)) {
    if (op.tipo === "stock") {
      stockMap.set(op.articuloId, op.enStock);
    }
  }

  if (stockMap.size === 0) {
    return [...articulos];
  }

  return articulos.map((art) => {
    const pendiente = stockMap.get(art.id);
    if (pendiente === undefined || pendiente === art.enStock) {
      return art;
    }
    return { ...art, enStock: pendiente };
  });
}

export function aplicarPendientesLista(
  lista: ListaComprasDetalle,
  ops: readonly OperacionPendiente[],
  usuarioId?: string,
): { lista: ListaComprasDetalle; finalizadaPendiente: boolean } {
  const targetUser = usuarioId ?? lista.usuarioId;
  const filtradas = ops.filter((op) => op.usuarioId === targetUser);

  const carritoMap = new Map<string, boolean>();
  let finalizadaPendiente = false;

  for (const op of compactarCola(filtradas)) {
    if (op.tipo === "carrito" && op.listaId === lista.id) {
      carritoMap.set(op.detalleId, op.compradoFinal);
    } else if (op.tipo === "finalizar" && op.listaId === lista.id) {
      finalizadaPendiente = true;
    }
  }

  if (carritoMap.size === 0) {
    return { lista, finalizadaPendiente };
  }

  const detalles = lista.detalles.map((d) => {
    const pendiente = carritoMap.get(d.id);
    if (pendiente === undefined || pendiente === d.compradoFinal) {
      return d;
    }
    return { ...d, compradoFinal: pendiente };
  });

  return {
    lista: { ...lista, detalles },
    finalizadaPendiente,
  };
}

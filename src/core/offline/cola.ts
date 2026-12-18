import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";
import type { OperacionPendiente } from "@/core/offline/types";

function claveOperacion(op: OperacionPendiente): string {
  switch (op.tipo) {
    case "stock":
      return `stock:${op.articuloId}`;
    case "carrito":
      return `carrito:${op.listaId}:${op.detalleId}`;
    case "finalizar":
      return `finalizar:${op.listaId}`;
  }
}

/**
 * Compacta la cola dejando solo la última operación por entidad/campo
 * y mueve cualquier operación `finalizar` al final para asegurar que
 * primero se sincronicen todas las marcas del carrito.
 */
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

/**
 * Superpone operaciones `stock` pendientes sobre los artículos de la alacena.
 */
export function aplicarPendientesAlacena(
  articulos: readonly Articulo[],
  ops: readonly OperacionPendiente[],
): Articulo[] {
  const stockMap = new Map<string, boolean>();
  for (const op of compactarCola(ops)) {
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

/**
 * Superpone operaciones `carrito` y `finalizar` pendientes sobre la lista activa.
 */
export function aplicarPendientesLista(
  lista: ListaComprasDetalle,
  ops: readonly OperacionPendiente[],
): { lista: ListaComprasDetalle; finalizadaPendiente: boolean } {
  const carritoMap = new Map<string, boolean>();
  let finalizadaPendiente = false;

  for (const op of compactarCola(ops)) {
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

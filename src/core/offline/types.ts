import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";

export interface SnapshotAlacena {
  clave: "alacena";
  articulos: Articulo[];
  presupuestoLimiteCentavos: number;
  guardadoEn: string;
}

export interface SnapshotLista {
  clave: "lista";
  lista: ListaComprasDetalle;
  articulosAlacena: Articulo[];
  guardadoEn: string;
}

export type SnapshotLocal = SnapshotAlacena | SnapshotLista;

export type OperacionPendiente =
  | {
      id: string;
      tipo: "stock";
      articuloId: string;
      enStock: boolean;
      creadaEn: number;
    }
  | {
      id: string;
      tipo: "carrito";
      listaId: string;
      detalleId: string;
      compradoFinal: boolean;
      creadaEn: number;
    }
  | {
      id: string;
      tipo: "finalizar";
      listaId: string;
      creadaEn: number;
    };

import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";
import type { SnapshotAlacena, SnapshotLista } from "@/core/offline/types";
import { idbGet, idbPut, STORES } from "@/infrastructure/offline/idb";

export async function guardarSnapshotAlacena(data: {
  articulos: Articulo[];
  presupuestoLimiteCentavos: number;
}): Promise<string | null> {
  const guardadoEn = new Date().toISOString();
  const snapshot: SnapshotAlacena = {
    clave: "alacena",
    articulos: data.articulos,
    presupuestoLimiteCentavos: data.presupuestoLimiteCentavos,
    guardadoEn,
  };
  const ok = await idbPut(STORES.snapshots, snapshot);
  return ok ? guardadoEn : null;
}

export function leerSnapshotAlacena(): Promise<SnapshotAlacena | null> {
  return idbGet<SnapshotAlacena>(STORES.snapshots, "alacena");
}

export async function guardarSnapshotLista(data: {
  lista: ListaComprasDetalle;
  articulosAlacena: Articulo[];
}): Promise<string | null> {
  const guardadoEn = new Date().toISOString();
  const snapshot: SnapshotLista = {
    clave: "lista",
    lista: data.lista,
    articulosAlacena: data.articulosAlacena,
    guardadoEn,
  };
  const ok = await idbPut(STORES.snapshots, snapshot);
  return ok ? guardadoEn : null;
}

export function leerSnapshotLista(): Promise<SnapshotLista | null> {
  return idbGet<SnapshotLista>(STORES.snapshots, "lista");
}

export function formatearFechaSnapshot(isoString: string): string {
  const fecha = new Date(isoString);
  if (Number.isNaN(fecha.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(fecha);
}

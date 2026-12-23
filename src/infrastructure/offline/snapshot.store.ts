import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";
import type { SnapshotAlacena, SnapshotLista } from "@/core/offline/types";
import { idbDelete, idbGet, idbPut, STORES } from "@/infrastructure/offline/idb";

function claveAlacena(usuarioId: string): string {
  return `alacena:${usuarioId}`;
}

function claveLista(usuarioId: string): string {
  return `lista:${usuarioId}`;
}

export async function guardarSnapshotAlacena(data: {
  usuarioId: string;
  articulos: Articulo[];
  presupuestoLimiteCentavos: number;
}): Promise<string | null> {
  const guardadoEn = new Date().toISOString();
  const snapshot: SnapshotAlacena = {
    clave: claveAlacena(data.usuarioId),
    usuarioId: data.usuarioId,
    articulos: data.articulos,
    presupuestoLimiteCentavos: data.presupuestoLimiteCentavos,
    guardadoEn,
  };
  const ok = await idbPut(STORES.snapshots, snapshot);
  return ok ? guardadoEn : null;
}

export function leerSnapshotAlacena(
  usuarioId: string,
): Promise<SnapshotAlacena | null> {
  return idbGet<SnapshotAlacena>(STORES.snapshots, claveAlacena(usuarioId));
}

export async function guardarSnapshotLista(data: {
  usuarioId: string;
  lista: ListaComprasDetalle;
  articulosAlacena: Articulo[];
}): Promise<string | null> {
  const guardadoEn = new Date().toISOString();
  const snapshot: SnapshotLista = {
    clave: claveLista(data.usuarioId),
    usuarioId: data.usuarioId,
    lista: data.lista,
    articulosAlacena: data.articulosAlacena,
    guardadoEn,
  };
  const ok = await idbPut(STORES.snapshots, snapshot);
  return ok ? guardadoEn : null;
}

export function leerSnapshotLista(
  usuarioId: string,
): Promise<SnapshotLista | null> {
  return idbGet<SnapshotLista>(STORES.snapshots, claveLista(usuarioId));
}

export async function limpiarSnapshotsUsuario(
  usuarioId: string,
): Promise<void> {
  await Promise.all([
    idbDelete(STORES.snapshots, claveAlacena(usuarioId)),
    idbDelete(STORES.snapshots, claveLista(usuarioId)),
  ]);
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

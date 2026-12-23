import { compactarCola } from "@/core/offline/cola";
import type { OperacionPendiente } from "@/core/offline/types";
import {
  idbDelete,
  idbGet,
  idbGetAll,
  idbPut,
  idbReplaceAll,
  STORES,
} from "@/infrastructure/offline/idb";
import { limpiarSnapshotsUsuario } from "@/infrastructure/offline/snapshot.store";

const LOCK_KEY = "sync_lock";
const LOCK_TTL_MS = 30_000;

interface SyncLockRecord {
  clave: string;
  ownerId: string;
  expiresAt: number;
}

export async function listarOperacionesPendientes(
  usuarioId: string,
): Promise<OperacionPendiente[]> {
  const raw = await idbGetAll<OperacionPendiente>(STORES.cola);
  const delUsuario = raw.filter((op) => op.usuarioId === usuarioId);
  return compactarCola(delUsuario);
}

export type NuevaOperacionUsuario =
  | { usuarioId: string; tipo: "stock"; articuloId: string; enStock: boolean }
  | {
      usuarioId: string;
      tipo: "carrito";
      listaId: string;
      detalleId: string;
      compradoFinal: boolean;
    }
  | { usuarioId: string; tipo: "finalizar"; listaId: string };

export async function encolarOperacion(
  nueva: NuevaOperacionUsuario,
): Promise<OperacionPendiente[]> {
  const existentes = await idbGetAll<OperacionPendiente>(STORES.cola);
  const op = {
    ...nueva,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    creadaEn: Date.now(),
  } as OperacionPendiente;

  const compactadaGlobal = compactarCola([...existentes, op]);
  await idbReplaceAll(STORES.cola, compactadaGlobal);
  return compactadaGlobal.filter((item) => item.usuarioId === nueva.usuarioId);
}

export async function eliminarOperacionPendiente(
  id: string,
  usuarioId: string,
): Promise<OperacionPendiente[]> {
  await idbDelete(STORES.cola, id);
  return listarOperacionesPendientes(usuarioId);
}

export async function limpiarDatosOfflineUsuario(
  usuarioId: string,
): Promise<void> {
  const todas = await idbGetAll<OperacionPendiente>(STORES.cola);
  const deOtrosUsuarios = todas.filter((op) => op.usuarioId !== usuarioId);
  await Promise.all([
    idbReplaceAll(STORES.cola, deOtrosUsuarios),
    limpiarSnapshotsUsuario(usuarioId),
  ]);
}

export async function adquirirLockSync(ownerId: string): Promise<boolean> {
  const now = Date.now();
  const actual = await idbGet<SyncLockRecord>(STORES.meta, LOCK_KEY);

  if (actual && actual.ownerId !== ownerId && actual.expiresAt > now) {
    return false;
  }

  return idbPut<SyncLockRecord>(STORES.meta, {
    clave: LOCK_KEY,
    ownerId,
    expiresAt: now + LOCK_TTL_MS,
  });
}

export async function liberarLockSync(ownerId: string): Promise<void> {
  const actual = await idbGet<SyncLockRecord>(STORES.meta, LOCK_KEY);
  if (actual && actual.ownerId === ownerId) {
    await idbDelete(STORES.meta, LOCK_KEY);
  }
}

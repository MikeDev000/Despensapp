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

const LOCK_KEY = "sync_lock";
const LOCK_TTL_MS = 30_000;

interface SyncLockRecord {
  clave: string;
  ownerId: string;
  expiresAt: number;
}

export async function listarOperacionesPendientes(): Promise<
  OperacionPendiente[]
> {
  const raw = await idbGetAll<OperacionPendiente>(STORES.cola);
  return compactarCola(raw);
}

export async function encolarOperacion(
  nueva: Omit<OperacionPendiente, "id" | "creadaEn">,
): Promise<OperacionPendiente[]> {
  const existentes = await idbGetAll<OperacionPendiente>(STORES.cola);
  const op = {
    ...nueva,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    creadaEn: Date.now(),
  } as OperacionPendiente;

  const compactada = compactarCola([...existentes, op]);
  await idbReplaceAll(STORES.cola, compactada);
  return compactada;
}

export async function eliminarOperacionPendiente(
  id: string,
): Promise<OperacionPendiente[]> {
  await idbDelete(STORES.cola, id);
  return listarOperacionesPendientes();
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

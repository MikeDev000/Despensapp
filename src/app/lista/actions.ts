"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/app/alacena/actions";
import type { ForzarIrDeCompras } from "@/core/engine/irDeCompras";
import { CACHE_TAGS } from "@/infrastructure/cache/tags";
import {
  agregarArticuloAListaRepo,
  finalizarListaTransaccionalRepo,
  quitarDetalleDeListaRepo,
  toggleCompradoDetalleRepo,
} from "@/infrastructure/repositories/lista.repo";
import { getUsuarioActual } from "@/infrastructure/repositories/usuario.repo";
import {
  obtenerOGenerarListaBorrador,
  resolverIrDeCompras,
} from "@/infrastructure/services/lista.service";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esUuidValido(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

function invalidarLista(): void {
  updateTag(CACHE_TAGS.lista);
  revalidatePath("/lista");
}

export type IrDeComprasConfirmacion = {
  accion: "confirmar";
  enCarrito: number;
  pendientes: number;
};

export async function irDeCompras(
  forzar?: ForzarIrDeCompras,
): Promise<ActionResult<IrDeComprasConfirmacion>> {
  const resultado = await resolverIrDeCompras(forzar);

  if (resultado.accion === "confirmar") {
    return {
      ok: true,
      data: resultado,
    };
  }

  invalidarLista();
  redirect("/lista");
}

export async function regenerarListaCompras(): Promise<ActionResult> {
  try {
    await obtenerOGenerarListaBorrador({
      regenerar: true,
      conservarComprados: true,
    });
    invalidarLista();
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo regenerar la lista de compras." };
  }
}

export async function toggleCompradoItem(
  listaId: string,
  detalleId: string,
  compradoFinal: boolean,
): Promise<ActionResult> {
  if (
    !esUuidValido(listaId) ||
    !esUuidValido(detalleId) ||
    typeof compradoFinal !== "boolean"
  ) {
    return { ok: false, error: "Datos inválidos." };
  }

  try {
    const usuario = await getUsuarioActual();
    const ok = await toggleCompradoDetalleRepo(
      listaId,
      detalleId,
      usuario.id,
      compradoFinal,
    );

    if (!ok) {
      return { ok: false, error: "No se pudo actualizar el artículo en la lista." };
    }

    invalidarLista();
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo actualizar el artículo en la lista." };
  }
}

export async function quitarItemDeLista(
  listaId: string,
  detalleId: string,
): Promise<ActionResult> {
  if (!esUuidValido(listaId) || !esUuidValido(detalleId)) {
    return { ok: false, error: "Datos inválidos." };
  }

  try {
    const usuario = await getUsuarioActual();
    const ok = await quitarDetalleDeListaRepo(listaId, detalleId, usuario.id);
    if (!ok) {
      return { ok: false, error: "No se pudo quitar el artículo de la lista." };
    }

    invalidarLista();
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo quitar el artículo de la lista." };
  }
}

export async function agregarItemALista(
  listaId: string,
  articuloId: string,
): Promise<ActionResult> {
  if (!esUuidValido(listaId) || !esUuidValido(articuloId)) {
    return { ok: false, error: "Datos inválidos." };
  }

  try {
    const usuario = await getUsuarioActual();
    const ok = await agregarArticuloAListaRepo(listaId, articuloId, usuario.id);
    if (!ok) {
      return { ok: false, error: "No se pudo agregar el artículo a la lista." };
    }

    invalidarLista();
    return { ok: true };
  } catch {
    return { ok: false, error: "No se pudo agregar el artículo a la lista." };
  }
}

export async function finalizarCompra(
  listaId: string,
): Promise<ActionResult<{ restockCount: number }>> {
  if (!esUuidValido(listaId)) {
    return { ok: false, error: "Identificador de lista inválido." };
  }

  try {
    const usuario = await getUsuarioActual();
    const result = await finalizarListaTransaccionalRepo(listaId, usuario.id);
    if (!result.finalizada) {
      return { ok: false, error: "No se encontró la lista de compras." };
    }

    updateTag(CACHE_TAGS.lista);
    updateTag(CACHE_TAGS.alacena);
    revalidatePath("/lista");
    revalidatePath("/alacena");
    return { ok: true, data: { restockCount: result.restockCount } };
  } catch {
    return { ok: false, error: "No se pudo finalizar la compra." };
  }
}

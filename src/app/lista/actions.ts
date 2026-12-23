"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/app/alacena/actions";
import type { ForzarIrDeCompras } from "@/core/engine/irDeCompras";
import { requireSesionAction } from "@/infrastructure/auth/session";
import { cacheTags } from "@/infrastructure/cache/tags";
import {
  agregarArticuloAListaRepo,
  finalizarListaTransaccionalRepo,
  quitarDetalleDeListaRepo,
  toggleCompradoDetalleRepo,
} from "@/infrastructure/repositories/lista.repo";
import {
  obtenerOGenerarListaBorrador,
  resolverIrDeCompras,
} from "@/infrastructure/services/lista.service";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esUuidValido(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

function invalidarListaUsuario(usuarioId: string): void {
  updateTag(cacheTags.lista(usuarioId));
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
  const authRes = await requireSesionAction();
  if (!authRes.ok) {
    redirect("/login?next=%2Flista");
  }

  const resultado = await resolverIrDeCompras(authRes.usuario.id, forzar);

  if (resultado.accion === "confirmar") {
    return {
      ok: true,
      data: resultado,
    };
  }

  invalidarListaUsuario(authRes.usuario.id);
  redirect("/lista");
}

export async function regenerarListaCompras(): Promise<ActionResult> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  try {
    await obtenerOGenerarListaBorrador(authRes.usuario.id, {
      regenerar: true,
      conservarComprados: true,
    });
    invalidarListaUsuario(authRes.usuario.id);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "No se pudo regenerar la lista de compras.",
      code: "ERROR",
    };
  }
}

export async function toggleCompradoItem(
  listaId: string,
  detalleId: string,
  compradoFinal: boolean,
): Promise<ActionResult> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (
    !esUuidValido(listaId) ||
    !esUuidValido(detalleId) ||
    typeof compradoFinal !== "boolean"
  ) {
    return { ok: false, error: "Datos inválidos.", code: "VALIDATION" };
  }

  try {
    const ok = await toggleCompradoDetalleRepo(
      listaId,
      detalleId,
      authRes.usuario.id,
      compradoFinal,
    );

    if (!ok) {
      return {
        ok: false,
        error: "No se pudo actualizar el artículo en la lista.",
        code: "NOT_FOUND",
      };
    }

    invalidarListaUsuario(authRes.usuario.id);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "No se pudo actualizar el artículo en la lista.",
      code: "ERROR",
    };
  }
}

export async function quitarItemDeLista(
  listaId: string,
  detalleId: string,
): Promise<ActionResult> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (!esUuidValido(listaId) || !esUuidValido(detalleId)) {
    return { ok: false, error: "Datos inválidos.", code: "VALIDATION" };
  }

  try {
    const ok = await quitarDetalleDeListaRepo(
      listaId,
      detalleId,
      authRes.usuario.id,
    );
    if (!ok) {
      return {
        ok: false,
        error: "No se pudo quitar el artículo de la lista.",
        code: "NOT_FOUND",
      };
    }

    invalidarListaUsuario(authRes.usuario.id);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "No se pudo quitar el artículo de la lista.",
      code: "ERROR",
    };
  }
}

export async function agregarItemALista(
  listaId: string,
  articuloId: string,
): Promise<ActionResult> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (!esUuidValido(listaId) || !esUuidValido(articuloId)) {
    return { ok: false, error: "Datos inválidos.", code: "VALIDATION" };
  }

  try {
    const ok = await agregarArticuloAListaRepo(
      listaId,
      articuloId,
      authRes.usuario.id,
    );
    if (!ok) {
      return {
        ok: false,
        error: "No se pudo agregar el artículo a la lista.",
        code: "NOT_FOUND",
      };
    }

    invalidarListaUsuario(authRes.usuario.id);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "No se pudo agregar el artículo a la lista.",
      code: "ERROR",
    };
  }
}

export async function finalizarCompra(
  listaId: string,
): Promise<ActionResult<{ restockCount: number }>> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (!esUuidValido(listaId)) {
    return {
      ok: false,
      error: "Identificador de lista inválido.",
      code: "VALIDATION",
    };
  }

  try {
    const result = await finalizarListaTransaccionalRepo(
      listaId,
      authRes.usuario.id,
    );
    if (!result.finalizada) {
      return {
        ok: false,
        error: "No se encontró la lista de compras.",
        code: "NOT_FOUND",
      };
    }

    updateTag(cacheTags.lista(authRes.usuario.id));
    updateTag(cacheTags.alacena(authRes.usuario.id));
    revalidatePath("/lista");
    revalidatePath("/alacena");
    return { ok: true, data: { restockCount: result.restockCount } };
  } catch {
    return {
      ok: false,
      error: "No se pudo finalizar la compra.",
      code: "ERROR",
    };
  }
}

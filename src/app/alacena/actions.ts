"use server";

import { revalidatePath, updateTag } from "next/cache";
import type { Articulo, Prioridad } from "@/core/domain/types";
import { toCentavos } from "@/core/money/centavos";
import { requireSesionAction } from "@/infrastructure/auth/session";
import { cacheTags } from "@/infrastructure/cache/tags";
import {
  actualizarArticuloRepo,
  actualizarEnStockRepo,
  crearArticuloRepo,
  desactivarArticuloRepo,
} from "@/infrastructure/repositories/articulo.repo";
import { actualizarPresupuestoLimite } from "@/infrastructure/repositories/usuario.repo";

export type ActionErrorCode =
  | "UNAUTHORIZED"
  | "VALIDATION"
  | "NOT_FOUND"
  | "ERROR";

export type ActionResult<T = undefined> =
  | (T extends undefined ? { ok: true } : { ok: true; data: T })
  | { ok: false; error: string; code?: ActionErrorCode };

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function esUuidValido(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

interface ArticuloPayloadValidado {
  nombre: string;
  prioridad: Prioridad;
  cantidadCompra: number;
  presentacion: string | null;
  precioUnitarioCentavos: number | null;
}

export interface ArticuloFormInput {
  nombre: string;
  prioridad: number;
  cantidadCompra: number;
  presentacion?: string | null;
  precioUnitario?: number | string | null;
}

function validarArticuloInput(
  input: ArticuloFormInput,
):
  | { ok: true; data: ArticuloPayloadValidado }
  | { ok: false; error: string; code: "VALIDATION" } {
  const nombre = typeof input.nombre === "string" ? input.nombre.trim() : "";
  if (nombre.length < 1 || nombre.length > 120) {
    return {
      ok: false,
      error: "Escribe un nombre válido (1 a 120 caracteres).",
      code: "VALIDATION",
    };
  }

  if (input.prioridad !== 1 && input.prioridad !== 2 && input.prioridad !== 3) {
    return {
      ok: false,
      error: "Selecciona una prioridad válida (P1, P2 o P3).",
      code: "VALIDATION",
    };
  }

  if (
    typeof input.cantidadCompra !== "number" ||
    !Number.isInteger(input.cantidadCompra) ||
    input.cantidadCompra < 1 ||
    input.cantidadCompra > 999
  ) {
    return {
      ok: false,
      error: "La cantidad habitual debe ser un entero entre 1 y 999.",
      code: "VALIDATION",
    };
  }

  const presentacionRaw =
    typeof input.presentacion === "string" ? input.presentacion.trim() : "";
  if (presentacionRaw.length > 40) {
    return {
      ok: false,
      error: "La presentación no debe exceder 40 caracteres.",
      code: "VALIDATION",
    };
  }
  const presentacion = presentacionRaw.length > 0 ? presentacionRaw : null;

  let precioUnitarioCentavos: number | null = null;
  const precioRaw = input.precioUnitario;
  if (
    precioRaw !== null &&
    precioRaw !== undefined &&
    String(precioRaw).trim() !== ""
  ) {
    const parsed = Number(precioRaw);
    if (!Number.isFinite(parsed) || parsed < 0 || parsed > 999999.99) {
      return {
        ok: false,
        error: "El precio debe ser un monto válido mayor o igual a 0.",
        code: "VALIDATION",
      };
    }
    precioUnitarioCentavos = toCentavos(parsed);
  }

  return {
    ok: true,
    data: {
      nombre,
      prioridad: input.prioridad,
      cantidadCompra: input.cantidadCompra,
      presentacion,
      precioUnitarioCentavos,
    },
  };
}

function invalidarAlacenaUsuario(usuarioId: string): void {
  updateTag(cacheTags.alacena(usuarioId));
  revalidatePath("/alacena");
}

export async function crearArticulo(
  input: ArticuloFormInput,
): Promise<ActionResult<Articulo>> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  const validacion = validarArticuloInput(input);
  if (!validacion.ok) return validacion;

  try {
    const { data } = validacion;
    const creado = await crearArticuloRepo({
      usuarioId: authRes.usuario.id,
      nombre: data.nombre,
      prioridad: data.prioridad,
      cantidadCompra: data.cantidadCompra,
      presentacion: data.presentacion,
      precioUnitarioCentavos: data.precioUnitarioCentavos,
      origenPrecio: data.precioUnitarioCentavos !== null ? "MANUAL" : null,
      enStock: false,
    });

    invalidarAlacenaUsuario(authRes.usuario.id);
    return { ok: true, data: creado };
  } catch {
    return {
      ok: false,
      error: "No se pudo guardar el artículo.",
      code: "ERROR",
    };
  }
}

export async function editarArticulo(
  articuloId: string,
  input: ArticuloFormInput,
): Promise<ActionResult<Articulo>> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (!esUuidValido(articuloId)) {
    return {
      ok: false,
      error: "Identificador de artículo inválido.",
      code: "VALIDATION",
    };
  }

  const validacion = validarArticuloInput(input);
  if (!validacion.ok) return validacion;

  try {
    const { data } = validacion;
    const actualizado = await actualizarArticuloRepo(
      articuloId,
      authRes.usuario.id,
      {
        nombre: data.nombre,
        prioridad: data.prioridad,
        cantidadCompra: data.cantidadCompra,
        presentacion: data.presentacion,
        precioUnitarioCentavos: data.precioUnitarioCentavos,
        origenPrecio: data.precioUnitarioCentavos !== null ? "MANUAL" : null,
      },
    );

    if (!actualizado) {
      return {
        ok: false,
        error: "No se encontró el artículo.",
        code: "NOT_FOUND",
      };
    }

    invalidarAlacenaUsuario(authRes.usuario.id);
    return { ok: true, data: actualizado };
  } catch {
    return {
      ok: false,
      error: "No se pudo actualizar el artículo.",
      code: "ERROR",
    };
  }
}

export async function eliminarArticulo(
  articuloId: string,
): Promise<ActionResult> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (!esUuidValido(articuloId)) {
    return {
      ok: false,
      error: "Identificador de artículo inválido.",
      code: "VALIDATION",
    };
  }

  try {
    const desactivado = await desactivarArticuloRepo(
      articuloId,
      authRes.usuario.id,
    );
    if (!desactivado) {
      return {
        ok: false,
        error: "No se encontró el artículo.",
        code: "NOT_FOUND",
      };
    }

    invalidarAlacenaUsuario(authRes.usuario.id);
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "No se pudo eliminar el artículo.",
      code: "ERROR",
    };
  }
}

export async function toggleEnStock(
  articuloId: string,
  enStock: boolean,
): Promise<ActionResult<Articulo>> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (!esUuidValido(articuloId) || typeof enStock !== "boolean") {
    return {
      ok: false,
      error: "Datos inválidos para actualizar inventario.",
      code: "VALIDATION",
    };
  }

  try {
    const actualizado = await actualizarEnStockRepo(
      articuloId,
      authRes.usuario.id,
      enStock,
    );

    if (!actualizado) {
      return {
        ok: false,
        error: "No se encontró el artículo.",
        code: "NOT_FOUND",
      };
    }

    invalidarAlacenaUsuario(authRes.usuario.id);
    return { ok: true, data: actualizado };
  } catch {
    return {
      ok: false,
      error: "No se pudo actualizar el estado del artículo.",
      code: "ERROR",
    };
  }
}

export async function actualizarPresupuesto(
  presupuestoPesos: number,
): Promise<ActionResult<{ presupuestoLimiteCentavos: number }>> {
  const authRes = await requireSesionAction();
  if (!authRes.ok) return authRes;

  if (
    typeof presupuestoPesos !== "number" ||
    !Number.isFinite(presupuestoPesos) ||
    presupuestoPesos < 0 ||
    presupuestoPesos > 9999999.99
  ) {
    return {
      ok: false,
      error: "Ingresa un presupuesto válido mayor o igual a 0.",
      code: "VALIDATION",
    };
  }

  try {
    const centavos = toCentavos(presupuestoPesos);
    const actualizado = await actualizarPresupuestoLimite(
      authRes.usuario.id,
      centavos,
    );

    updateTag(cacheTags.usuario(authRes.usuario.id));
    updateTag(cacheTags.alacena(authRes.usuario.id));
    revalidatePath("/alacena");
    return {
      ok: true,
      data: {
        presupuestoLimiteCentavos: actualizado.presupuestoLimiteCentavos,
      },
    };
  } catch {
    return {
      ok: false,
      error: "No se pudo actualizar el presupuesto.",
      code: "ERROR",
    };
  }
}

import "server-only";
import { cacheTag } from "next/cache";
import { redirect } from "next/navigation";
import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";
import { generarListaCompras } from "@/core/engine/generarListaCompras";
import {
  decidirAccionIrDeCompras,
  type ForzarIrDeCompras,
} from "@/core/engine/irDeCompras";
import {
  requireSesion,
  type SesionUsuario,
} from "@/infrastructure/auth/session";
import { cacheTags } from "@/infrastructure/cache/tags";
import { listarArticulosActivos } from "@/infrastructure/repositories/articulo.repo";
import {
  contarCompradosEnBorradorRepo,
  obtenerListaBorradorRepo,
  reemplazarListaBorradorRepo,
} from "@/infrastructure/repositories/lista.repo";
import { obtenerUsuarioPorId } from "@/infrastructure/repositories/usuario.repo";

async function getListaPorUsuarioId(usuarioId: string) {
  "use cache";
  cacheTag(
    cacheTags.lista(usuarioId),
    cacheTags.alacena(usuarioId),
    cacheTags.usuario(usuarioId),
  );

  const [usuarioDb, lista, articulos] = await Promise.all([
    obtenerUsuarioPorId(usuarioId),
    obtenerListaBorradorRepo(usuarioId),
    listarArticulosActivos(usuarioId),
  ]);

  if (!usuarioDb) {
    return null;
  }

  return { lista, articulos };
}

export async function getListaDelUsuarioAutenticado(
  nextPath = "/lista",
): Promise<{
  sesion: SesionUsuario;
  lista: ListaComprasDetalle | null;
  articulos: Articulo[];
}> {
  const sesion = await requireSesion({ nextPath });
  const data = await getListaPorUsuarioId(sesion.id);

  if (!data) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  return {
    sesion,
    lista: data.lista,
    articulos: data.articulos,
  };
}

export async function obtenerOGenerarListaBorrador(
  usuarioId: string,
  options?: {
    regenerar?: boolean;
    conservarComprados?: boolean;
  },
): Promise<ListaComprasDetalle> {
  if (!options?.regenerar) {
    const existente = await obtenerListaBorradorRepo(usuarioId);
    if (existente) {
      return existente;
    }
  }

  const [usuarioDb, articulos] = await Promise.all([
    obtenerUsuarioPorId(usuarioId),
    listarArticulosActivos(usuarioId),
  ]);

  if (!usuarioDb) {
    throw new Error("Usuario no encontrado.");
  }

  const resultado = generarListaCompras(
    articulos,
    usuarioDb.presupuestoLimiteCentavos,
  );

  return reemplazarListaBorradorRepo({
    usuarioId,
    presupuestoSnapshotCentavos: usuarioDb.presupuestoLimiteCentavos,
    totalEstimadoCentavos: resultado.totalEstimadoCentavos,
    presupuestoExcedido: resultado.presupuestoExcedido,
    items: resultado.seleccionados,
    conservarComprados: options?.conservarComprados ?? false,
  });
}

export type ResultadoResolverIrDeCompras =
  | { accion: "redirigir" }
  | { accion: "confirmar"; enCarrito: number; pendientes: number };

export async function resolverIrDeCompras(
  usuarioId: string,
  forzar?: ForzarIrDeCompras,
): Promise<ResultadoResolverIrDeCompras> {
  const resumen = await contarCompradosEnBorradorRepo(usuarioId);

  const decision = decidirAccionIrDeCompras({
    existeBorrador: resumen !== null,
    enCarrito: resumen?.enCarrito ?? 0,
    forzar,
  });

  if (decision === "confirmar" && resumen) {
    return {
      accion: "confirmar",
      enCarrito: resumen.enCarrito,
      pendientes: resumen.pendientes,
    };
  }

  if (decision === "continuar") {
    return { accion: "redirigir" };
  }

  await obtenerOGenerarListaBorrador(usuarioId, {
    regenerar: true,
    conservarComprados:
      decision === "regenerar" && (resumen?.enCarrito ?? 0) > 0,
  });

  return { accion: "redirigir" };
}

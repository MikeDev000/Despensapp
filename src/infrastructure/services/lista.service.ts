import type { ListaComprasDetalle } from "@/core/domain/types";
import { generarListaCompras } from "@/core/engine/generarListaCompras";
import {
  decidirAccionIrDeCompras,
  type ForzarIrDeCompras,
} from "@/core/engine/irDeCompras";
import { listarArticulosActivos } from "@/infrastructure/repositories/articulo.repo";
import {
  contarCompradosEnBorradorRepo,
  obtenerListaBorradorRepo,
  reemplazarListaBorradorRepo,
} from "@/infrastructure/repositories/lista.repo";
import { getUsuarioActual } from "@/infrastructure/repositories/usuario.repo";

export async function obtenerOGenerarListaBorrador(options?: {
  regenerar?: boolean;
  conservarComprados?: boolean;
}): Promise<ListaComprasDetalle> {
  const usuario = await getUsuarioActual();

  if (!options?.regenerar) {
    const existente = await obtenerListaBorradorRepo(usuario.id);
    if (existente) {
      return existente;
    }
  }

  const articulos = await listarArticulosActivos(usuario.id);
  const resultado = generarListaCompras(
    articulos,
    usuario.presupuestoLimiteCentavos,
  );

  return reemplazarListaBorradorRepo({
    usuarioId: usuario.id,
    presupuestoSnapshotCentavos: usuario.presupuestoLimiteCentavos,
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
  forzar?: ForzarIrDeCompras,
): Promise<ResultadoResolverIrDeCompras> {
  const usuario = await getUsuarioActual();
  const resumen = await contarCompradosEnBorradorRepo(usuario.id);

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

  await obtenerOGenerarListaBorrador({
    regenerar: true,
    conservarComprados: decision === "regenerar" && (resumen?.enCarrito ?? 0) > 0,
  });

  return { accion: "redirigir" };
}

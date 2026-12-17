import type { ListaComprasDetalle } from "@/core/domain/types";
import { generarListaCompras } from "@/core/engine/generarListaCompras";
import { listarArticulosActivos } from "@/infrastructure/repositories/articulo.repo";
import {
  obtenerListaBorradorRepo,
  reemplazarListaBorradorRepo,
} from "@/infrastructure/repositories/lista.repo";
import { getUsuarioActual } from "@/infrastructure/repositories/usuario.repo";

export async function obtenerOGenerarListaBorrador(options?: {
  regenerar?: boolean;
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
  });
}

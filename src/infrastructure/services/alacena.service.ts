import "server-only";
import { cacheTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  requireSesion,
  type SesionUsuario,
} from "@/infrastructure/auth/session";
import { cacheTags } from "@/infrastructure/cache/tags";
import { listarArticulosActivos } from "@/infrastructure/repositories/articulo.repo";
import { obtenerUsuarioPorId } from "@/infrastructure/repositories/usuario.repo";

async function getAlacenaPorUsuarioId(usuarioId: string) {
  "use cache";
  cacheTag(cacheTags.alacena(usuarioId), cacheTags.usuario(usuarioId));

  const [usuarioDb, articulos] = await Promise.all([
    obtenerUsuarioPorId(usuarioId),
    listarArticulosActivos(usuarioId),
  ]);

  if (!usuarioDb) {
    return null;
  }

  return {
    articulos,
    presupuestoLimiteCentavos: usuarioDb.presupuestoLimiteCentavos,
  };
}

export async function getAlacenaDelUsuarioAutenticado(
  nextPath = "/alacena",
): Promise<{
  sesion: SesionUsuario;
  articulos: Awaited<ReturnType<typeof listarArticulosActivos>>;
  presupuestoLimiteCentavos: number;
}> {
  const sesion = await requireSesion({ nextPath });
  const data = await getAlacenaPorUsuarioId(sesion.id);

  if (!data) {
    redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  }

  return {
    sesion,
    articulos: data.articulos,
    presupuestoLimiteCentavos: data.presupuestoLimiteCentavos,
  };
}

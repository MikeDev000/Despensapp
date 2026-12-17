import type { Usuario } from "@/core/domain/types";
import { centavosADecimalString, toCentavos } from "@/core/money/centavos";
import type { Usuario as PrismaUsuario } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/db/prisma";

const USUARIO_FAMILIAR_ID = "00000000-0000-4000-8000-000000000001";

function mapUsuario(row: PrismaUsuario): Usuario {
  return {
    id: row.id,
    nombre: row.nombre,
    presupuestoLimiteCentavos: toCentavos(row.presupuestoLimite.toString()),
  };
}

export async function getUsuarioActual(): Promise<Usuario> {
  const usuarioPorId = await prisma.usuario.findUnique({
    where: { id: USUARIO_FAMILIAR_ID },
  });

  if (usuarioPorId) {
    return mapUsuario(usuarioPorId);
  }

  const primerUsuario = await prisma.usuario.findFirst({
    orderBy: { nombre: "asc" },
  });

  if (!primerUsuario) {
    throw new Error(
      "No existe ningún usuario en la base de datos. Ejecuta `npx prisma db seed`.",
    );
  }

  return mapUsuario(primerUsuario);
}

export async function actualizarPresupuestoLimite(
  usuarioId: string,
  presupuestoLimiteCentavos: number,
): Promise<Usuario> {
  const updated = await prisma.usuario.update({
    where: { id: usuarioId },
    data: {
      presupuestoLimite: centavosADecimalString(presupuestoLimiteCentavos),
    },
  });

  return mapUsuario(updated);
}

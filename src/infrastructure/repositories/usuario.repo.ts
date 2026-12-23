import type { Usuario } from "@/core/domain/types";
import { centavosADecimalString, toCentavos } from "@/core/money/centavos";
import type { Usuario as PrismaUsuario } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/db/prisma";

function mapUsuario(row: PrismaUsuario): Usuario {
  return {
    id: row.id,
    nombre: row.nombre,
    nombreCasa: row.nombreCasa,
    email: row.email,
    username: row.username,
    presupuestoLimiteCentavos: toCentavos(row.presupuestoLimite.toString()),
  };
}

export async function obtenerUsuarioPorId(id: string): Promise<Usuario | null> {
  const row = await prisma.usuario.findUnique({
    where: { id },
  });

  return row ? mapUsuario(row) : null;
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

export async function actualizarNombreCasaRepo(
  usuarioId: string,
  nombreCasa: string,
): Promise<Usuario> {
  const updated = await prisma.usuario.update({
    where: { id: usuarioId },
    data: { nombreCasa },
  });

  return mapUsuario(updated);
}

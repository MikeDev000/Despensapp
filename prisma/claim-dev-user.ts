import "dotenv/config";
import { prisma } from "../src/infrastructure/db/prisma";

const SEED_USUARIO_ID = "00000000-0000-4000-8000-000000000001";

async function main() {
  const claimEmail = (process.env.DEV_CLAIM_EMAIL ?? process.argv[2] ?? "")
    .trim()
    .toLowerCase();

  if (!claimEmail) {
    console.error(
      "Uso: DEV_CLAIM_EMAIL=tu@correo.com npx tsx prisma/claim-dev-user.ts (o pasa el correo como argumento).",
    );
    process.exitCode = 1;
    return;
  }

  const destino = await prisma.usuario.findFirst({
    where: {
      email: {
        equals: claimEmail,
        mode: "insensitive",
      },
    },
  });

  if (!destino) {
    console.error(
      `No se encontró ningún usuario registrado con el correo "${claimEmail}". Inicia sesión primero en la app y vuelve a ejecutar este script.`,
    );
    process.exitCode = 1;
    return;
  }

  if (destino.id === SEED_USUARIO_ID) {
    console.log("El usuario del seed ya está vinculado a ese correo.");
    return;
  }

  const resultado = await prisma.$transaction(async (tx) => {
    const articulos = await tx.articulo.updateMany({
      where: { usuarioId: SEED_USUARIO_ID },
      data: { usuarioId: destino.id },
    });

    const listas = await tx.listaCompras.updateMany({
      where: { usuarioId: SEED_USUARIO_ID },
      data: { usuarioId: destino.id },
    });

    return {
      articulosMovidos: articulos.count,
      listasMovidas: listas.count,
    };
  });

  console.log(
    `Datos de seed reclamados por "${destino.nombre}" (${destino.email}): ${resultado.articulosMovidos} artículos y ${resultado.listasMovidas} listas reasignados.`,
  );
}

main()
  .catch((err) => {
    console.error("Error reclamando datos de seed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

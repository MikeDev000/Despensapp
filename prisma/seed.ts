import "dotenv/config";
import { OrigenPrecio } from "../src/generated/prisma/client";
import { prisma } from "../src/infrastructure/db/prisma";

const USUARIO_FAMILIAR_ID = "00000000-0000-4000-8000-000000000001";

interface ArticuloSeed {
  id: string;
  nombre: string;
  cantidadCompra: number;
  presentacion: string;
  precioUnitario: string;
  prioridad: 1 | 2 | 3;
  enStock: boolean;
}

const ARTICULOS_INICIALES: readonly ArticuloSeed[] = [
  { id: "00000000-0000-4000-8000-000000000101", nombre: "Leche entera Alpura", cantidadCompra: 6, presentacion: "1 L", precioUnitario: "28.00", prioridad: 1, enStock: false },
  { id: "00000000-0000-4000-8000-000000000102", nombre: "Huevo blanco San Juan", cantidadCompra: 1, presentacion: "30 pzas", precioUnitario: "98.00", prioridad: 1, enStock: false },
  { id: "00000000-0000-4000-8000-000000000103", nombre: "Pechuga de pollo fresca", cantidadCompra: 2, presentacion: "1 kg", precioUnitario: "145.00", prioridad: 1, enStock: false },
  { id: "00000000-0000-4000-8000-000000000104", nombre: "Papel higiénico 12 rollos", cantidadCompra: 1, presentacion: "1 pqte", precioUnitario: "185.00", prioridad: 1, enStock: false },
  { id: "00000000-0000-4000-8000-000000000105", nombre: "Carne molida de res", cantidadCompra: 1, presentacion: "1.5 kg", precioUnitario: "345.00", prioridad: 1, enStock: false },
  { id: "00000000-0000-4000-8000-000000000106", nombre: "Aceite vegetal Nutrioli", cantidadCompra: 2, presentacion: "1 L", precioUnitario: "56.00", prioridad: 2, enStock: false },
  { id: "00000000-0000-4000-8000-000000000107", nombre: "Detergente líquido ropa", cantidadCompra: 1, presentacion: "5 L", precioUnitario: "249.00", prioridad: 2, enStock: false },
  { id: "00000000-0000-4000-8000-000000000108", nombre: "Café molido de Veracruz", cantidadCompra: 1, presentacion: "900 g", precioUnitario: "265.00", prioridad: 2, enStock: false },
  { id: "00000000-0000-4000-8000-000000000109", nombre: "Queso panela artesanal", cantidadCompra: 1, presentacion: "1 kg", precioUnitario: "198.00", prioridad: 2, enStock: false },
  { id: "00000000-0000-4000-8000-000000000110", nombre: "Queso manchego rebanado", cantidadCompra: 1, presentacion: "800 g", precioUnitario: "215.00", prioridad: 3, enStock: false },
  { id: "00000000-0000-4000-8000-000000000111", nombre: "Aceitunas verdes sin hueso", cantidadCompra: 2, presentacion: "1 frasco", precioUnitario: "70.00", prioridad: 3, enStock: false },
  { id: "00000000-0000-4000-8000-000000000112", nombre: "Nueces y almendras mixtas", cantidadCompra: 1, presentacion: "500 g", precioUnitario: "245.00", prioridad: 3, enStock: false },
  { id: "00000000-0000-4000-8000-000000000113", nombre: "Salmón congelado en filetes", cantidadCompra: 1, presentacion: "1 kg", precioUnitario: "630.00", prioridad: 3, enStock: false },
  { id: "00000000-0000-4000-8000-000000000114", nombre: "Arroz súper extra", cantidadCompra: 2, presentacion: "1 kg", precioUnitario: "34.00", prioridad: 1, enStock: true },
  { id: "00000000-0000-4000-8000-000000000115", nombre: "Frijol negro Querétaro", cantidadCompra: 2, presentacion: "1 kg", precioUnitario: "42.00", prioridad: 1, enStock: true },
  { id: "00000000-0000-4000-8000-000000000116", nombre: "Sal de grano refinada", cantidadCompra: 1, presentacion: "1 kg", precioUnitario: "24.00", prioridad: 2, enStock: true },
  { id: "00000000-0000-4000-8000-000000000117", nombre: "Avena en hojuelas", cantidadCompra: 1, presentacion: "1.5 kg", precioUnitario: "62.00", prioridad: 2, enStock: true },
  { id: "00000000-0000-4000-8000-000000000118", nombre: "Miel de abeja natural", cantidadCompra: 1, presentacion: "500 g", precioUnitario: "135.00", prioridad: 3, enStock: true },
];

async function main() {
  const usuario = await prisma.usuario.upsert({
    where: { id: USUARIO_FAMILIAR_ID },
    update: {},
    create: {
      id: USUARIO_FAMILIAR_ID,
      nombre: "Familia",
      presupuestoLimite: "3000.00",
    },
  });

  for (const item of ARTICULOS_INICIALES) {
    await prisma.articulo.upsert({
      where: { id: item.id },
      update: {},
      create: {
        id: item.id,
        usuarioId: usuario.id,
        nombre: item.nombre,
        prioridad: item.prioridad,
        cantidadCompra: item.cantidadCompra,
        presentacion: item.presentacion,
        precioUnitario: item.precioUnitario,
        origenPrecio: OrigenPrecio.MANUAL,
        enStock: item.enStock,
        activo: true,
      },
    });
  }

  console.log(
    `Seed completado: usuario "${usuario.nombre}" + ${ARTICULOS_INICIALES.length} artículos.`,
  );
}

main()
  .catch((error) => {
    console.error("Error ejecutando seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import type { ArticuloMotor, ResumenFaltantes } from "@/core/domain/types";
import { calcularCostoItemCentavos } from "@/core/engine/generarListaCompras";

export function resumenFaltantes(
  articulos: readonly ArticuloMotor[],
): ResumenFaltantes {
  let count = 0;
  let totalCentavos = 0;
  let sinPrecioCount = 0;

  for (const articulo of articulos) {
    if (articulo.enStock) {
      continue;
    }
    count += 1;
    if (articulo.precioUnitarioCentavos === null) {
      sinPrecioCount += 1;
    }
    totalCentavos += calcularCostoItemCentavos(
      articulo.precioUnitarioCentavos,
      articulo.cantidadCompra,
    );
  }

  return {
    count,
    totalCentavos,
    sinPrecioCount,
  };
}

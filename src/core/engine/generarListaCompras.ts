import type {
  ArticuloMotor,
  ItemSeleccionado,
  ResultadoMotor,
} from "@/core/domain/types";

export function calcularCostoItemCentavos(
  precioUnitarioCentavos: number | null,
  cantidadCompra: number,
): number {
  const precio = precioUnitarioCentavos ?? 0;
  return precio * cantidadCompra;
}

export function generarListaCompras(
  articulos: readonly ArticuloMotor[],
  presupuestoLimiteCentavos: number,
): ResultadoMotor {
  const limite = Math.max(0, presupuestoLimiteCentavos);

  const candidatos: ItemSeleccionado[] = articulos
    .filter((articulo) => articulo.enStock === false)
    .map((articulo) => {
      const sinPrecio = articulo.precioUnitarioCentavos === null;
      const precioUnitarioCentavos = articulo.precioUnitarioCentavos ?? 0;
      const costoItemCentavos = calcularCostoItemCentavos(
        articulo.precioUnitarioCentavos,
        articulo.cantidadCompra,
      );

      return {
        articuloId: articulo.id,
        nombre: articulo.nombre,
        prioridad: articulo.prioridad,
        cantidad: articulo.cantidadCompra,
        precioUnitarioCentavos,
        costoItemCentavos,
        sinPrecio,
      };
    })
    .sort((a, b) => {
      if (a.prioridad !== b.prioridad) {
        return a.prioridad - b.prioridad;
      }
      if (a.costoItemCentavos !== b.costoItemCentavos) {
        return a.costoItemCentavos - b.costoItemCentavos;
      }
      return a.articuloId.localeCompare(b.articuloId);
    });

  const seleccionados: ItemSeleccionado[] = [];
  const descartados: ItemSeleccionado[] = [];
  let totalEstimadoCentavos = 0;

  for (const item of candidatos) {
    if (item.prioridad === 1) {
      seleccionados.push(item);
      totalEstimadoCentavos += item.costoItemCentavos;
      continue;
    }

    if (totalEstimadoCentavos + item.costoItemCentavos <= limite) {
      seleccionados.push(item);
      totalEstimadoCentavos += item.costoItemCentavos;
      continue;
    }

    descartados.push(item);
  }

  return {
    seleccionados,
    descartados,
    totalEstimadoCentavos,
    presupuestoExcedido: totalEstimadoCentavos > limite,
  };
}

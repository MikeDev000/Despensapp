import { describe, expect, it } from "vitest";
import type { ArticuloMotor } from "@/core/domain/types";
import { generarListaCompras } from "@/core/engine/generarListaCompras";
import { resumenFaltantes } from "@/core/engine/resumenFaltantes";

function mkArticulo(overrides: Partial<ArticuloMotor> & { id: string }): ArticuloMotor {
  return {
    nombre: `Artículo ${overrides.id}`,
    prioridad: 2,
    cantidadCompra: 1,
    precioUnitarioCentavos: 100_00,
    enStock: false,
    ...overrides,
  };
}

describe("generarListaCompras", () => {
  it("excluye artículos con enStock === true sin importar su prioridad", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "a1", prioridad: 1, enStock: true, precioUnitarioCentavos: 50_00 }),
      mkArticulo({ id: "a2", prioridad: 2, enStock: true, precioUnitarioCentavos: 30_00 }),
      mkArticulo({ id: "a3", prioridad: 3, enStock: true, precioUnitarioCentavos: 10_00 }),
      mkArticulo({ id: "a4", prioridad: 2, enStock: false, precioUnitarioCentavos: 80_00 }),
    ];

    const resultado = generarListaCompras(articulos, 500_00);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual(["a4"]);
    expect(resultado.descartados).toEqual([]);
    expect(resultado.totalEstimadoCentavos).toBe(80_00);
    expect(resultado.presupuestoExcedido).toBe(false);
  });

  it("ordena por prioridad ASC y desempata por menor costo_item (precio * cantidad)", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "p2-caro", prioridad: 2, precioUnitarioCentavos: 60_00, cantidadCompra: 3 }), // 180
      mkArticulo({ id: "p2-barato", prioridad: 2, precioUnitarioCentavos: 80_00, cantidadCompra: 1 }), // 80
      mkArticulo({ id: "p1-caro", prioridad: 1, precioUnitarioCentavos: 200_00, cantidadCompra: 1 }), // 200
      mkArticulo({ id: "p1-barato", prioridad: 1, precioUnitarioCentavos: 50_00, cantidadCompra: 2 }), // 100
      mkArticulo({ id: "p3-unico", prioridad: 3, precioUnitarioCentavos: 25_00, cantidadCompra: 1 }), // 25
    ];

    const resultado = generarListaCompras(articulos, 1000_00);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual([
      "p1-barato",
      "p1-caro",
      "p2-barato",
      "p2-caro",
      "p3-unico",
    ]);
    expect(resultado.totalEstimadoCentavos).toBe(585_00);
    expect(resultado.presupuestoExcedido).toBe(false);
  });

  it("incluye obligatoriamente Prioridad 1 y activa presupuestoExcedido = true si rebasa el límite", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "p1-1", prioridad: 1, precioUnitarioCentavos: 250_00 }),
      mkArticulo({ id: "p1-2", prioridad: 1, precioUnitarioCentavos: 300_00 }),
      mkArticulo({ id: "p2-1", prioridad: 2, precioUnitarioCentavos: 50_00 }),
    ];

    const resultado = generarListaCompras(articulos, 400_00);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual(["p1-1", "p1-2"]);
    expect(resultado.descartados.map((i) => i.articuloId)).toEqual(["p2-1"]);
    expect(resultado.totalEstimadoCentavos).toBe(550_00);
    expect(resultado.presupuestoExcedido).toBe(true);
  });

  it("continúa evaluando (continue, no break) cuando un ítem no cabe pero uno posterior más barato sí cabe", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "p1", prioridad: 1, precioUnitarioCentavos: 700_00 }),
      mkArticulo({ id: "p2-no-cabe", prioridad: 2, precioUnitarioCentavos: 400_00 }),
      mkArticulo({ id: "p3-si-cabe", prioridad: 3, precioUnitarioCentavos: 180_00 }),
      mkArticulo({ id: "p3-no-cabe", prioridad: 3, precioUnitarioCentavos: 250_00 }),
    ];

    // Límite 1000: entra p1 (700), quedan 300. p2-no-cabe (400) se descarta, p3-si-cabe (180) entra (total 880), p3-no-cabe (250) se descarta.
    const resultado = generarListaCompras(articulos, 1000_00);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual([
      "p1",
      "p3-si-cabe",
    ]);
    expect(resultado.descartados.map((i) => i.articuloId)).toEqual([
      "p2-no-cabe",
      "p3-no-cabe",
    ]);
    expect(resultado.totalEstimadoCentavos).toBe(880_00);
    expect(resultado.presupuestoExcedido).toBe(false);
  });

  it("maneja lista vacía correctamente", () => {
    const resultado = generarListaCompras([], 3000_00);

    expect(resultado.seleccionados).toEqual([]);
    expect(resultado.descartados).toEqual([]);
    expect(resultado.totalEstimadoCentavos).toBe(0);
    expect(resultado.presupuestoExcedido).toBe(false);
  });

  it("no marca presupuestoExcedido cuando el total es exactamente igual al límite", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "p1", prioridad: 1, precioUnitarioCentavos: 150_00 }),
      mkArticulo({ id: "p2", prioridad: 2, precioUnitarioCentavos: 150_00 }),
    ];

    const resultado = generarListaCompras(articulos, 300_00);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual(["p1", "p2"]);
    expect(resultado.totalEstimadoCentavos).toBe(300_00);
    expect(resultado.presupuestoExcedido).toBe(false);
  });

  it("maneja presupuesto 0: P1 entra con alerta y P2/P3 con precio se descartan", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "p1", prioridad: 1, precioUnitarioCentavos: 100_00 }),
      mkArticulo({ id: "p2", prioridad: 2, precioUnitarioCentavos: 50_00 }),
    ];

    const resultado = generarListaCompras(articulos, 0);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual(["p1"]);
    expect(resultado.descartados.map((i) => i.articuloId)).toEqual(["p2"]);
    expect(resultado.presupuestoExcedido).toBe(true);
  });

  it("trata artículos sin precio como costo 0 y marca sinPrecio = true", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "sin-precio", prioridad: 2, precioUnitarioCentavos: null, cantidadCompra: 3 }),
      mkArticulo({ id: "con-precio", prioridad: 2, precioUnitarioCentavos: 120_00, cantidadCompra: 1 }),
    ];

    const resultado = generarListaCompras(articulos, 120_00);

    expect(resultado.seleccionados).toHaveLength(2);
    expect(resultado.seleccionados[0]).toMatchObject({
      articuloId: "sin-precio",
      precioUnitarioCentavos: 0,
      costoItemCentavos: 0,
      sinPrecio: true,
    });
    expect(resultado.seleccionados[1]).toMatchObject({
      articuloId: "con-precio",
      costoItemCentavos: 120_00,
      sinPrecio: false,
    });
    expect(resultado.totalEstimadoCentavos).toBe(120_00);
    expect(resultado.presupuestoExcedido).toBe(false);
  });

  it("funciona con solo artículos P3 y sin mutar el arreglo de entrada", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "p3-b", prioridad: 3, precioUnitarioCentavos: 200_00 }),
      mkArticulo({ id: "p3-a", prioridad: 3, precioUnitarioCentavos: 100_00 }),
    ];
    const copiaOriginal = articulos.map((a) => ({ ...a }));

    const resultado = generarListaCompras(articulos, 150_00);

    expect(resultado.seleccionados.map((i) => i.articuloId)).toEqual(["p3-a"]);
    expect(resultado.descartados.map((i) => i.articuloId)).toEqual(["p3-b"]);
    expect(articulos).toEqual(copiaOriginal);
  });
});

describe("resumenFaltantes", () => {
  it("calcula cantidad de faltantes, total en centavos y conteo sin precio", () => {
    const articulos: ArticuloMotor[] = [
      mkArticulo({ id: "1", enStock: false, precioUnitarioCentavos: 28_00, cantidadCompra: 6 }), // 168
      mkArticulo({ id: "2", enStock: false, precioUnitarioCentavos: null, cantidadCompra: 2 }), // 0
      mkArticulo({ id: "3", enStock: true, precioUnitarioCentavos: 500_00, cantidadCompra: 1 }), // ignorado
    ];

    expect(resumenFaltantes(articulos)).toEqual({
      count: 2,
      totalCentavos: 168_00,
      sinPrecioCount: 1,
    });
  });
});

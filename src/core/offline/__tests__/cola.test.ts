import { describe, expect, it } from "vitest";
import type { Articulo, ListaComprasDetalle } from "@/core/domain/types";
import {
  aplicarPendientesAlacena,
  aplicarPendientesLista,
  compactarCola,
} from "@/core/offline/cola";
import type { OperacionPendiente } from "@/core/offline/types";

const ARTICULO_BASE: Articulo = {
  id: "art-1",
  usuarioId: "usr-1",
  nombre: "Leche",
  prioridad: 1,
  cantidadCompra: 2,
  presentacion: "1 L",
  precioUnitarioCentavos: 2800,
  origenPrecio: "MANUAL",
  enStock: false,
  activo: true,
  updatedAt: "2026-12-17T00:00:00.000Z",
};

const LISTA_BASE: ListaComprasDetalle = {
  id: "lista-1",
  usuarioId: "usr-1",
  presupuestoSnapshotCentavos: 300000,
  totalEstimadoCentavos: 5600,
  presupuestoExcedido: false,
  estado: "BORRADOR",
  fechaCreacion: "2026-12-17T00:00:00.000Z",
  detalles: [
    {
      id: "det-1",
      listaId: "lista-1",
      articuloId: "art-1",
      nombre: "Leche",
      prioridad: 1,
      presentacion: "1 L",
      cantidadComprada: 2,
      precioUnitarioAplicadoCentavos: 2800,
      costoItemCentavos: 5600,
      incluidoPorMotor: true,
      compradoFinal: false,
    },
  ],
};

describe("compactarCola", () => {
  it("colapsa múltiples toggles del mismo artículo y usuario en la última operación", () => {
    const ops: OperacionPendiente[] = [
      { id: "1", usuarioId: "usr-1", tipo: "stock", articuloId: "art-1", enStock: true, creadaEn: 100 },
      { id: "2", usuarioId: "usr-1", tipo: "stock", articuloId: "art-1", enStock: false, creadaEn: 200 },
      { id: "3", usuarioId: "usr-1", tipo: "stock", articuloId: "art-1", enStock: true, creadaEn: 300 },
    ];

    const compactada = compactarCola(ops);

    expect(compactada).toHaveLength(1);
    expect(compactada[0]).toMatchObject({
      usuarioId: "usr-1",
      tipo: "stock",
      articuloId: "art-1",
      enStock: true,
    });
  });

  it("no mezcla operaciones de usuarios distintos aunque compartan IDs", () => {
    const ops: OperacionPendiente[] = [
      { id: "1", usuarioId: "usr-1", tipo: "stock", articuloId: "art-1", enStock: true, creadaEn: 100 },
      { id: "2", usuarioId: "usr-2", tipo: "stock", articuloId: "art-1", enStock: false, creadaEn: 200 },
    ];

    const compactada = compactarCola(ops);
    expect(compactada).toHaveLength(2);
  });

  it("coloca finalizar siempre al final aunque se haya encolado antes", () => {
    const ops: OperacionPendiente[] = [
      { id: "1", usuarioId: "usr-1", tipo: "finalizar", listaId: "lista-1", creadaEn: 100 },
      {
        id: "2",
        usuarioId: "usr-1",
        tipo: "carrito",
        listaId: "lista-1",
        detalleId: "det-1",
        compradoFinal: true,
        creadaEn: 200,
      },
      { id: "3", usuarioId: "usr-1", tipo: "stock", articuloId: "art-1", enStock: true, creadaEn: 150 },
    ];

    const compactada = compactarCola(ops);

    expect(compactada.map((o) => o.tipo)).toEqual([
      "stock",
      "carrito",
      "finalizar",
    ]);
  });
});

describe("aplicarPendientesAlacena", () => {
  it("superpone solo cambios del usuario activo sin mutar la entrada", () => {
    const ops: OperacionPendiente[] = [
      { id: "1", usuarioId: "usr-1", tipo: "stock", articuloId: "art-1", enStock: true, creadaEn: 10 },
      { id: "2", usuarioId: "usr-2", tipo: "stock", articuloId: "art-1", enStock: false, creadaEn: 20 },
    ];

    const resultado = aplicarPendientesAlacena([ARTICULO_BASE], ops, "usr-1");

    expect(resultado[0].enStock).toBe(true);
    expect(ARTICULO_BASE.enStock).toBe(false);
  });
});

describe("aplicarPendientesLista", () => {
  it("aplica marcas de carrito y detecta cierre pendiente solo del usuario dueño de la lista", () => {
    const ops: OperacionPendiente[] = [
      {
        id: "1",
        usuarioId: "usr-1",
        tipo: "carrito",
        listaId: "lista-1",
        detalleId: "det-1",
        compradoFinal: true,
        creadaEn: 10,
      },
      { id: "2", usuarioId: "usr-1", tipo: "finalizar", listaId: "lista-1", creadaEn: 20 },
      {
        id: "3",
        usuarioId: "usr-2",
        tipo: "carrito",
        listaId: "lista-1",
        detalleId: "det-1",
        compradoFinal: false,
        creadaEn: 30,
      },
    ];

    const resultado = aplicarPendientesLista(LISTA_BASE, ops, "usr-1");

    expect(resultado.lista.detalles[0].compradoFinal).toBe(true);
    expect(resultado.finalizadaPendiente).toBe(true);
    expect(LISTA_BASE.detalles[0].compradoFinal).toBe(false);
  });
});

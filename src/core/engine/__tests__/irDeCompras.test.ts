import { describe, expect, it } from "vitest";
import { decidirAccionIrDeCompras } from "@/core/engine/irDeCompras";

describe("decidirAccionIrDeCompras", () => {
  it("genera lista nueva cuando no existe borrador", () => {
    expect(
      decidirAccionIrDeCompras({ existeBorrador: false, enCarrito: 0 }),
    ).toBe("generar");
  });

  it("regenera automáticamente si el borrador tiene 0 artículos en carrito", () => {
    expect(
      decidirAccionIrDeCompras({ existeBorrador: true, enCarrito: 0 }),
    ).toBe("regenerar");
  });

  it("pide confirmación si el borrador tiene artículos en carrito y no hay forzar", () => {
    expect(
      decidirAccionIrDeCompras({ existeBorrador: true, enCarrito: 3 }),
    ).toBe("confirmar");
  });

  it("continúa el borrador cuando se fuerza continuar", () => {
    expect(
      decidirAccionIrDeCompras({
        existeBorrador: true,
        enCarrito: 3,
        forzar: "continuar",
      }),
    ).toBe("continuar");
  });

  it("regenera el borrador cuando se fuerza regenerar", () => {
    expect(
      decidirAccionIrDeCompras({
        existeBorrador: true,
        enCarrito: 3,
        forzar: "regenerar",
      }),
    ).toBe("regenerar");
  });
});

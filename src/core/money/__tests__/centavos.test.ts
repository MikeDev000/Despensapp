import { describe, expect, it } from "vitest";
import {
  centavosADecimalString,
  formatMXN,
  fromCentavos,
  toCentavos,
} from "@/core/money/centavos";

describe("utilidades de centavos", () => {
  it("convierte montos numéricos y strings a centavos enteros", () => {
    expect(toCentavos(145.5)).toBe(14550);
    expect(toCentavos("3000.00")).toBe(300000);
    expect(toCentavos(0.1 + 0.2)).toBe(30);
  });

  it("lanza error con montos no finitos", () => {
    expect(() => toCentavos(Number.NaN)).toThrow(RangeError);
    expect(() => toCentavos("abc")).toThrow(RangeError);
  });

  it("convierte centavos a string decimal y número", () => {
    expect(centavosADecimalString(14550)).toBe("145.50");
    expect(centavosADecimalString(300000)).toBe("3000.00");
    expect(fromCentavos(14550)).toBe(145.5);
  });

  it("formatea en MXN respetando centavos opcionales y sufijo", () => {
    expect(formatMXN(300000)).toBe("$3,000");
    expect(formatMXN(300000, { conSufijo: true })).toBe("$3,000 MXN");
    expect(formatMXN(14550)).toBe("$145.50");
    expect(formatMXN(14500, { siempreCentavos: true, conSufijo: true })).toBe(
      "$145.00 MXN",
    );
  });
});

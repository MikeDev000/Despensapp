import { describe, expect, it } from "vitest";
import { sanitizarRutaNext } from "@/core/auth/rutas";

describe("sanitizarRutaNext", () => {
  it("conserva rutas internas válidas incluyendo query strings de deep links NFC", () => {
    expect(sanitizarRutaNext("/alacena")).toBe("/alacena");
    expect(sanitizarRutaNext("/alacena?filtro=out")).toBe("/alacena?filtro=out");
    expect(sanitizarRutaNext("/lista")).toBe("/lista");
  });

  it("rechaza URLs externas, protocol-relative y backslashes devolviendo /alacena", () => {
    expect(sanitizarRutaNext("https://evil.com")).toBe("/alacena");
    expect(sanitizarRutaNext("//evil.com/alacena")).toBe("/alacena");
    expect(sanitizarRutaNext("/\\evil.com")).toBe("/alacena");
    expect(sanitizarRutaNext("javascript:alert(1)")).toBe("/alacena");
  });

  it("evita bucles hacia /login o /api/auth", () => {
    expect(sanitizarRutaNext("/login")).toBe("/alacena");
    expect(sanitizarRutaNext("/login?next=/lista")).toBe("/alacena");
    expect(sanitizarRutaNext("/api/auth/signin")).toBe("/alacena");
  });

  it("maneja valores vacíos, nulos o arreglos", () => {
    expect(sanitizarRutaNext(undefined)).toBe("/alacena");
    expect(sanitizarRutaNext(null)).toBe("/alacena");
    expect(sanitizarRutaNext("")).toBe("/alacena");
    expect(sanitizarRutaNext(["/lista", "/alacena"])).toBe("/lista");
  });
});

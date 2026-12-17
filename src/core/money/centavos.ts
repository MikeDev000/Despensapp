const mxnFormatterConCentavos = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const mxnFormatterEntero = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Convierte un monto decimal (ej. 145.5 o "145.50") a centavos enteros.
 */
export function toCentavos(monto: number | string): number {
  const num = typeof monto === "string" ? Number(monto) : monto;
  if (!Number.isFinite(num)) {
    throw new RangeError(`Monto inválido: ${String(monto)}`);
  }
  return Math.round(num * 100);
}

/**
 * Convierte centavos enteros a string decimal con 2 decimales (para Prisma Decimal).
 */
export function centavosADecimalString(centavos: number): string {
  if (!Number.isInteger(centavos)) {
    throw new RangeError(`Los centavos deben ser un entero: ${centavos}`);
  }
  return (centavos / 100).toFixed(2);
}

/**
 * Convierte centavos enteros a número decimal (pesos).
 */
export function fromCentavos(centavos: number): number {
  return centavos / 100;
}

/**
 * Formatea centavos en pesos mexicanos (ej. "$3,000" o "$145.50").
 * Si `siempreCentavos` es false (default), omite `.00` cuando es monto exacto.
 */
export function formatMXN(
  centavos: number,
  options?: { siempreCentavos?: boolean; conSufijo?: boolean },
): string {
  const pesos = centavos / 100;
  const mostrarCentavos =
    options?.siempreCentavos === true || centavos % 100 !== 0;
  const formatted = mostrarCentavos
    ? mxnFormatterConCentavos.format(pesos)
    : mxnFormatterEntero.format(pesos);

  return options?.conSufijo ? `${formatted} MXN` : formatted;
}

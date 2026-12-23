const RUTA_DEFAULT = "/alacena";

/**
 * Valida y normaliza el parámetro `next` de redirección tras login/onboarding.
 * Solo permite rutas internas relativas que comiencen con `/` (no `//`, no esquemas,
 * no `/login` ni `/api/auth`) para evitar open redirects y bucles.
 */
export function sanitizarRutaNext(
  raw: string | string[] | null | undefined,
): string {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (typeof candidate !== "string") {
    return RUTA_DEFAULT;
  }

  const trimmed = candidate.trim();
  if (
    trimmed.length === 0 ||
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\") ||
    /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
  ) {
    return RUTA_DEFAULT;
  }

  if (
    trimmed === "/login" ||
    trimmed.startsWith("/login?") ||
    trimmed.startsWith("/api/auth")
  ) {
    return RUTA_DEFAULT;
  }

  return trimmed;
}

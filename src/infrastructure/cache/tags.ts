export const cacheTags = {
  alacena: (usuarioId: string) => `alacena:${usuarioId}`,
  lista: (usuarioId: string) => `lista:${usuarioId}`,
  usuario: (usuarioId: string) => `usuario:${usuarioId}`,
} as const;

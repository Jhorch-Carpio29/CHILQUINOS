export class DomainError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: 400 | 401 | 403 | 404 | 409 | 429 | 500 = 400,
  ) {
    super(message);
  }
}
export const unauthorized = (m = "Debes iniciar sesión") => new DomainError("UNAUTHORIZED", m, 401);
export const forbidden = (m = "No tienes permiso para esto") => new DomainError("FORBIDDEN", m, 403);
export const notFound = (m = "No encontrado") => new DomainError("NOT_FOUND", m, 404);
export const tooMany = (m = "Demasiados intentos, espera un momento") =>
  new DomainError("RATE_LIMITED", m, 429);

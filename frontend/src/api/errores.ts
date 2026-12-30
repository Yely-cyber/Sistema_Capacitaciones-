import { isAxiosError } from 'axios'

/** Mensaje para mostrar al usuario a partir de un error de la API. */
export function mensajeDeError(
  error: unknown,
  porDefecto = 'No se pudo completar la acción.',
): string {
  if (isAxiosError<{ message?: string | string[] }>(error)) {
    if (!error.response) return 'No se pudo conectar con el servidor. Revisa tu conexión.'
    const mensaje = error.response.data?.message
    if (Array.isArray(mensaje)) return mensaje.join('. ')
    if (mensaje) return mensaje
  }
  return porDefecto
}

/** Código HTTP del error, si lo hay. */
export function estadoHttp(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}

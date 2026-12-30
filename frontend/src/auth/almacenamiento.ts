/**
 * Guarda la sesión en el navegador.
 * "Recordarme" (ST-1.4): localStorage si está marcado; sessionStorage si no.
 */
import type { Sesion } from './tipos'

const CLAVE = 'siscap_sesion'

/** Lee el contenido del JWT sin verificar la firma; la API sí la verifica. */
function leerPayload(token: string): { sub?: number; exp?: number } | null {
  try {
    const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(base64)) as { sub?: number; exp?: number }
  } catch {
    return null
  }
}

function tokenVencido(token: string): boolean {
  const payload = leerPayload(token)
  if (!payload) return true
  return typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()
}

export function leerSesion(): Sesion | null {
  const texto = localStorage.getItem(CLAVE) ?? sessionStorage.getItem(CLAVE)
  if (!texto) return null
  try {
    const sesion = JSON.parse(texto) as Sesion
    if (tokenVencido(sesion.token)) {
      borrarSesion()
      return null
    }
    return sesion
  } catch {
    borrarSesion()
    return null
  }
}

export function guardarSesion(sesion: Sesion, recordar: boolean): void {
  borrarSesion()
  const almacen = recordar ? localStorage : sessionStorage
  almacen.setItem(CLAVE, JSON.stringify(sesion))
}

export function borrarSesion(): void {
  localStorage.removeItem(CLAVE)
  sessionStorage.removeItem(CLAVE)
}

export function obtenerToken(): string | null {
  return leerSesion()?.token ?? null
}

/** Id del usuario con sesión iniciada (el campo sub del token). */
export function idUsuarioActual(): number | null {
  const token = obtenerToken()
  const sub = token ? leerPayload(token)?.sub : undefined
  return typeof sub === 'number' ? sub : null
}

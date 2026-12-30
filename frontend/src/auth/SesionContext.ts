import { createContext } from 'react'
import type { RespuestaLogin, UsuarioSesion } from './tipos'

export interface SesionContextValor {
  usuario: UsuarioSesion | null
  /** Llamar después de un POST /auth/login exitoso (ST-1.4). */
  iniciarSesion: (respuesta: RespuestaLogin, recordar: boolean) => void
  /** expirada = true cuando la API rechazó el token o este venció. */
  cerrarSesion: (expirada?: boolean) => void
  /** true si la última sesión terminó por expiración: el login muestra el aviso. */
  sesionExpirada: boolean
}

export const SesionContext = createContext<SesionContextValor | null>(null)

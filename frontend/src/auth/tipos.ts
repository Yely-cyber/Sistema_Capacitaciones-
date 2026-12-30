export type Rol = 'COORDINADOR' | 'INSTRUCTOR' | 'PARTICIPANTE'

export interface UsuarioSesion {
  nombres: string
  rol: Rol
}

export interface Sesion {
  token: string
  usuario: UsuarioSesion
}

/** Respuesta de POST /auth/login */
export interface RespuestaLogin {
  access_token: string
  usuario: UsuarioSesion
}

/** Panel inicial de cada rol en la web */
export const RUTA_INICIO: Record<Rol, string | null> = {
  COORDINADOR: '/coordinador',
  INSTRUCTOR: '/instructor',
  PARTICIPANTE: null, // el serenazgo solo usa la app móvil
}

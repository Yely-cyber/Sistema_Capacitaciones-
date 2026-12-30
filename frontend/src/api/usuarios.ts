import type { Rol } from '../auth/tipos'
import { api } from './cliente'
import type { TipoEntidad } from './entidades'

export const NOMBRE_ROL: Record<Rol, string> = {
  COORDINADOR: 'Coordinador',
  INSTRUCTOR: 'Instructor',
  PARTICIPANTE: 'Serenazgo',
}

export interface Usuario {
  id: number
  dni: string
  nombres: string
  apellidos: string
  rol: Rol
  activo: boolean
  entidadAliada: { id: number; nombre: string; tipo: TipoEntidad } | null
}

export interface ListaUsuarios {
  datos: Usuario[]
  total: number
  pagina: number
  porPagina: number
  resumen: { total: number; activos: number; inactivos: number }
}

export interface FiltrosUsuarios {
  rol?: Rol
  activo?: boolean
  buscar?: string
  pagina: number
  porPagina: number
}

export interface DatosUsuario {
  dni: string
  nombres: string
  apellidos: string
  rol: Rol
  entidadAliadaId?: number
  /** Obligatoria al registrar; al editar, solo si se quiere cambiar. */
  password?: string
  activo?: boolean
}

export async function listarUsuarios(filtros: FiltrosUsuarios): Promise<ListaUsuarios> {
  const params = Object.fromEntries(
    Object.entries(filtros).filter(([, v]) => v !== undefined && v !== ''),
  )
  const { data } = await api.get<ListaUsuarios>('/usuarios', { params })
  return data
}

export async function obtenerUsuario(id: number): Promise<Usuario> {
  const { data } = await api.get<Usuario>(`/usuarios/${id}`)
  return data
}

export async function crearUsuario(datos: DatosUsuario): Promise<Usuario> {
  const { data } = await api.post<Usuario>('/usuarios', datos)
  return data
}

export async function actualizarUsuario(
  id: number,
  datos: Partial<DatosUsuario>,
): Promise<Usuario> {
  const { data } = await api.patch<Usuario>(`/usuarios/${id}`, datos)
  return data
}

export async function cambiarEstadoUsuario(id: number, activo: boolean): Promise<Usuario> {
  const { data } = await api.patch<Usuario>(`/usuarios/${id}/estado`, { activo })
  return data
}

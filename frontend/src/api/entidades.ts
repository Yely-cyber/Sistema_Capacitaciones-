import { api } from './cliente'

export type TipoEntidad = 'PNP' | 'BOMBEROS' | 'OTRA'

export const NOMBRE_TIPO: Record<TipoEntidad, string> = {
  PNP: 'PNP',
  BOMBEROS: 'Bomberos',
  OTRA: 'Otra',
}

export interface EntidadAliada {
  id: number
  nombre: string
  tipo: TipoEntidad
  contacto: string
  activo: boolean
  instructores: number
  instructoresActivos: number
}

export interface DatosEntidad {
  nombre: string
  tipo: TipoEntidad
  contacto: string
}

export async function listarEntidades(): Promise<EntidadAliada[]> {
  const { data } = await api.get<EntidadAliada[]>('/entidades-aliadas')
  return data
}

export async function crearEntidad(datos: DatosEntidad): Promise<EntidadAliada> {
  const { data } = await api.post<EntidadAliada>('/entidades-aliadas', datos)
  return data
}

export async function actualizarEntidad(
  id: number,
  datos: Partial<DatosEntidad>,
): Promise<EntidadAliada> {
  const { data } = await api.patch<EntidadAliada>(`/entidades-aliadas/${id}`, datos)
  return data
}

export async function cambiarEstadoEntidad(id: number, activo: boolean): Promise<void> {
  await api.patch(`/entidades-aliadas/${id}/estado`, { activo })
}

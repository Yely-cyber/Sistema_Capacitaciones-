import { TipoEntidad } from '../entidades-aliadas/tipo-entidad.enum';
import { Rol } from './rol.enum';
import { Usuario } from './usuario.entity';

/** Lo que la API devuelve de un usuario. Nunca incluye la contraseña ni su hash. */
export interface UsuarioRespuesta {
  id: number;
  dni: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  activo: boolean;
  entidadAliada: { id: number; nombre: string; tipo: TipoEntidad } | null;
  creadoEn: Date;
  actualizadoEn: Date;
}

export function aRespuesta(u: Usuario): UsuarioRespuesta {
  return {
    id: u.id,
    dni: u.dni,
    nombres: u.nombres,
    apellidos: u.apellidos,
    rol: u.rol,
    activo: u.activo,
    entidadAliada: u.entidadAliada
      ? {
          id: u.entidadAliada.id,
          nombre: u.entidadAliada.nombre,
          tipo: u.entidadAliada.tipo,
        }
      : null,
    creadoEn: u.creadoEn,
    actualizadoEn: u.actualizadoEn,
  };
}

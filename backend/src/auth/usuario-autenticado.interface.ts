import { Rol } from '../usuarios/rol.enum';

/** Datos del usuario que quedan en request.user tras validar el token. */
export interface UsuarioAutenticado {
  id: number;
  dni: string;
  nombres: string;
  rol: Rol;
}

import { Rol } from '../usuarios/rol.enum';

export interface JwtPayload {
  sub: number;
  dni: string;
  rol: Rol;
}

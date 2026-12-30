import { SetMetadata } from '@nestjs/common';
import { Rol } from '../../usuarios/rol.enum';

export const ROLES_KEY = 'roles';

/** Acepta Rol.COORDINADOR o el texto 'COORDINADOR'. */
export type RolPermitido = Rol | `${Rol}`;

/**
 * Restringe una ruta (o un controlador completo) a los roles indicados.
 * Ej.: @Roles('COORDINADOR') o @Roles(Rol.COORDINADOR, Rol.INSTRUCTOR)
 */
export const Roles = (...roles: RolPermitido[]) =>
  SetMetadata(ROLES_KEY, roles);

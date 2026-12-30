import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { RolPermitido, ROLES_KEY } from '../decorators/roles.decorator';
import { UsuarioAutenticado } from '../usuario-autenticado.interface';

export const MENSAJE_SIN_PERMISOS = 'No tiene permisos para esta acción';

/**
 * Guard global que se ejecuta después de JwtAuthGuard.
 * Si la ruta no tiene @Roles(), basta con estar autenticado.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const rolesPermitidos = this.reflector.getAllAndOverride<
      RolPermitido[] | undefined
    >(ROLES_KEY, [context.getHandler(), context.getClass()]);

    if (!rolesPermitidos || rolesPermitidos.length === 0) {
      return true;
    }

    const usuario = context.switchToHttp().getRequest<Request>().user as
      UsuarioAutenticado | undefined;

    if (!usuario || !rolesPermitidos.includes(usuario.rol)) {
      throw new ForbiddenException(MENSAJE_SIN_PERMISOS);
    }
    return true;
  }
}

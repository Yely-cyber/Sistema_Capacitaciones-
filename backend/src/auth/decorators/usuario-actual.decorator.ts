import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { UsuarioAutenticado } from '../usuario-autenticado.interface';

/**
 * Inyecta el usuario autenticado en el controlador.
 * Ej.: perfil(@UsuarioActual() usuario: UsuarioAutenticado)
 */
export const UsuarioActual = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): UsuarioAutenticado => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.user as UsuarioAutenticado;
  },
);

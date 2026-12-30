import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Rol } from '../../usuarios/rol.enum';
import { RolPermitido } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

/** Crea un contexto falso con el usuario autenticado indicado. */
function crearContexto(rol?: Rol): ExecutionContext {
  const user = rol
    ? { id: 1, dni: '70000001', nombres: 'Demo', rol }
    : undefined;
  return {
    getHandler: () => () => undefined,
    getClass: () => class {},
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  const rutaConRoles = (roles: RolPermitido[] | undefined) =>
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('permite el acceso si el rol del usuario está permitido', () => {
    rutaConRoles(['COORDINADOR', 'INSTRUCTOR']);
    expect(guard.canActivate(crearContexto(Rol.INSTRUCTOR))).toBe(true);
  });

  it('acepta roles declarados con el enum', () => {
    rutaConRoles([Rol.PARTICIPANTE]);
    expect(guard.canActivate(crearContexto(Rol.PARTICIPANTE))).toBe(true);
  });

  it('responde 403 si el rol del usuario no está permitido', () => {
    rutaConRoles(['COORDINADOR']);
    expect(() => guard.canActivate(crearContexto(Rol.PARTICIPANTE))).toThrow(
      new ForbiddenException('No tiene permisos para esta acción'),
    );
  });

  it('permite el acceso si la ruta no tiene @Roles()', () => {
    rutaConRoles(undefined);
    expect(guard.canActivate(crearContexto(Rol.PARTICIPANTE))).toBe(true);
  });

  it('responde 403 si la ruta tiene @Roles() y no hay usuario', () => {
    rutaConRoles(['COORDINADOR']);
    expect(() => guard.canActivate(crearContexto())).toThrow(
      ForbiddenException,
    );
  });
});

import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { Rol } from '../usuarios/rol.enum';
import { Usuario } from '../usuarios/usuario.entity';
import { UsuariosService } from '../usuarios/usuarios.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let usuario: Usuario;
  const findByDniConPassword = jest.fn<Promise<Usuario | null>, [string]>();

  beforeAll(async () => {
    usuario = {
      id: 1,
      dni: '70000001',
      nombres: 'Carla',
      apellidos: 'Quispe Demo',
      passwordHash: await bcrypt.hash('Siscap2026!', 4),
      rol: Rol.COORDINADOR,
      activo: true,
    };
  });

  beforeEach(async () => {
    findByDniConPassword.mockReset();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsuariosService, useValue: { findByDniConPassword } },
        {
          provide: JwtService,
          useValue: new JwtService({
            secret: 'test',
            signOptions: { expiresIn: '8h' },
          }),
        },
      ],
    }).compile();
    authService = moduleRef.get(AuthService);
  });

  it('devuelve token y datos básicos con credenciales válidas', async () => {
    findByDniConPassword.mockResolvedValue(usuario);
    const res = await authService.login({
      dni: '70000001',
      password: 'Siscap2026!',
    });

    expect(res.usuario).toEqual({ nombres: 'Carla', rol: Rol.COORDINADOR });
    const payload = new JwtService({ secret: 'test' }).verify<
      Record<string, unknown>
    >(res.access_token);
    expect(payload).toMatchObject({
      sub: 1,
      dni: '70000001',
      rol: 'COORDINADOR',
    });
    expect(Number(payload.exp) - Number(payload.iat)).toBe(8 * 60 * 60);
  });

  it('rechaza con 401 si la contraseña es incorrecta', async () => {
    findByDniConPassword.mockResolvedValue(usuario);
    await expect(
      authService.login({ dni: '70000001', password: 'mala' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza con 401 si el DNI no existe', async () => {
    findByDniConPassword.mockResolvedValue(null);
    await expect(
      authService.login({ dni: '79999999', password: 'x' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rechaza con 403 si la cuenta está desactivada', async () => {
    findByDniConPassword.mockResolvedValue(
      Object.assign(new Usuario(), usuario, { activo: false }),
    );
    await expect(
      authService.login({ dni: '70000001', password: 'Siscap2026!' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});

/**
 * Pruebas e2e de ST-3.1 (SS-37). Requieren PostgreSQL con el seed cargado
 * (npm run seed) y el .env configurado.
 */
import {
  Controller,
  Get,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module';
import { Roles } from '../src/auth/decorators/roles.decorator';

// Controlador solo para pruebas: simula un endpoint exclusivo del coordinador
@Controller('prueba')
class PruebaController {
  @Roles('COORDINADOR')
  @Get('solo-coordinador')
  soloCoordinador() {
    return { ok: true };
  }
}

const PASSWORD = process.env.SEED_PASSWORD ?? 'Siscap2026!';

describe('Guards JWT y roles (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;

  const login = async (dni: string): Promise<string> => {
    const res = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ dni, password: PASSWORD })
      .expect(200);
    return (res.body as { access_token: string }).access_token;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [PruebaController],
    }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
    );
    await app.init();
    dataSource = moduleRef.get(DataSource);
  });

  afterAll(async () => {
    await app.close();
  });

  it('una ruta sin @Public() responde 401 sin token', async () => {
    const res = await request(app.getHttpServer())
      .get('/auth/perfil')
      .expect(401);
    expect(res.body).toMatchObject({ message: 'Sesión no válida o expirada' });
  });

  it('un token alterado responde 401', async () => {
    const token = await login('70000001');
    await request(app.getHttpServer())
      .get('/auth/perfil')
      .set('Authorization', `Bearer ${token}x`)
      .expect(401);
  });

  it('un token vencido responde 401', async () => {
    // Token con firma válida pero que venció hace 1 minuto
    const vencido = await app
      .get(JwtService)
      .signAsync(
        { sub: 1, dni: '70000001', rol: 'COORDINADOR' },
        { expiresIn: -60 },
      );
    const res = await request(app.getHttpServer())
      .get('/auth/perfil')
      .set('Authorization', `Bearer ${vencido}`)
      .expect(401);
    expect(res.body).toMatchObject({ message: 'Sesión no válida o expirada' });
  });

  it('con token válido, /auth/perfil devuelve el usuario sin la contraseña', async () => {
    const token = await login('70000002');
    const res = await request(app.getHttpServer())
      .get('/auth/perfil')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
    expect(res.body).toEqual({
      id: expect.any(Number),
      dni: '70000002',
      nombres: 'Mario',
      rol: 'INSTRUCTOR',
    });
  });

  it('@Roles("COORDINADOR") permite al coordinador', async () => {
    const token = await login('70000001');
    await request(app.getHttpServer())
      .get('/prueba/solo-coordinador')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it.each([
    ['instructor', '70000002'],
    ['serenazgo', '70000003'],
  ])('@Roles("COORDINADOR") responde 403 al %s', async (_nombre, dni) => {
    const token = await login(dni);
    const res = await request(app.getHttpServer())
      .get('/prueba/solo-coordinador')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
    expect(res.body).toMatchObject({
      message: 'No tiene permisos para esta acción',
    });
  });

  it('tras desactivar la cuenta, su token responde 401 en la siguiente petición', async () => {
    const token = await login('70000003');
    const perfil = () =>
      request(app.getHttpServer())
        .get('/auth/perfil')
        .set('Authorization', `Bearer ${token}`);

    await perfil().expect(200);
    await dataSource.query(
      'UPDATE usuarios SET activo = false WHERE dni = $1',
      ['70000003'],
    );
    try {
      await perfil().expect(401);
    } finally {
      await dataSource.query(
        'UPDATE usuarios SET activo = true WHERE dni = $1',
        ['70000003'],
      );
    }
  });

  it('la ruta pública / sigue respondiendo sin token', async () => {
    await request(app.getHttpServer()).get('/').expect(200);
  });
});

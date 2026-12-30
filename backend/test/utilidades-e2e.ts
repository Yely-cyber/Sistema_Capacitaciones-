import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';

export const PASSWORD_SEED = process.env.SEED_PASSWORD ?? 'Siscap2026!';

/** DNI del seed por rol. */
export const DNI = {
  coordinador: '70000001',
  instructor: '70000002',
  serenazgo: '70000003',
} as const;

export async function crearApp(): Promise<INestApplication<App>> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  await app.init();
  return app;
}

export async function obtenerToken(
  app: INestApplication<App>,
  dni: string,
  password = PASSWORD_SEED,
): Promise<string> {
  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ dni, password })
    .expect(200);
  return (res.body as { access_token: string }).access_token;
}

export type Metodo = 'get' | 'post' | 'patch';

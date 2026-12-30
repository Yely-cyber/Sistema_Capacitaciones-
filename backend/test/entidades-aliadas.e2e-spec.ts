/**
 * HU-02: endpoints de entidades aliadas (ST-2.3, ST-2.6) y su protección por rol (ST-3.4).
 * Las entidades de prueba empiezan con "E2E" y se borran al terminar.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { crearApp, DNI, Metodo, obtenerToken } from './utilidades-e2e';

interface EntidadApi {
  id: number;
  nombre: string;
  tipo: string;
  activo: boolean;
  instructores: number;
}

describe('Entidades aliadas (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  let tokenCoordinador: string;
  const tokensSinPermiso: Record<string, string> = {};

  const api = () => request(app.getHttpServer());
  const comoCoordinador = (metodo: Metodo, ruta: string) =>
    api()[metodo](ruta).set('Authorization', `Bearer ${tokenCoordinador}`);

  const borrarDatosDePrueba = async () => {
    await dataSource.query("DELETE FROM usuarios WHERE dni LIKE '7998%'");
    await dataSource.query(
      "DELETE FROM entidades_aliadas WHERE nombre LIKE 'E2E %'",
    );
  };

  beforeAll(async () => {
    app = await crearApp();
    dataSource = app.get(DataSource);
    await borrarDatosDePrueba();
    tokenCoordinador = await obtenerToken(app, DNI.coordinador);
    tokensSinPermiso.instructor = await obtenerToken(app, DNI.instructor);
    tokensSinPermiso.serenazgo = await obtenerToken(app, DNI.serenazgo);
  });

  afterAll(async () => {
    await borrarDatosDePrueba();
    await app.close();
  });

  describe('protección por rol (ST-3.4)', () => {
    const endpoints: [Metodo, string][] = [
      ['get', '/entidades-aliadas'],
      ['post', '/entidades-aliadas'],
      ['patch', '/entidades-aliadas/1'],
      ['patch', '/entidades-aliadas/1/estado'],
    ];

    it.each(endpoints)('%s %s sin token → 401', async (metodo, ruta) => {
      await api()[metodo](ruta).send({}).expect(401);
    });

    it.each(
      endpoints.flatMap(([m, r]) => [
        [m, r, 'instructor'],
        [m, r, 'serenazgo'],
      ]) as [Metodo, string, string][],
    )('%s %s con token de %s → 403', async (metodo, ruta, rol) => {
      await api()
        [metodo](ruta)
        .set('Authorization', `Bearer ${tokensSinPermiso[rol]}`)
        .send({})
        .expect(403);
    });
  });

  it('lista las entidades con la cantidad de instructores', async () => {
    const res = await comoCoordinador('get', '/entidades-aliadas').expect(200);
    const pnp = (res.body as EntidadApi[]).find((e) => e.tipo === 'PNP');
    expect(pnp?.instructores).toBeGreaterThanOrEqual(1);
  });

  it('registra, rechaza duplicados, edita, desactiva y reactiva', async () => {
    const creada = await comoCoordinador('post', '/entidades-aliadas')
      .send({
        nombre: 'E2E Serenazgo Vecino',
        tipo: 'OTRA',
        contacto: 'e2e@siscap.test',
      })
      .expect(201);
    const { id } = creada.body as EntidadApi;
    expect(creada.body).toMatchObject({ tipo: 'OTRA', activo: true });

    // El nombre se compara sin distinguir mayúsculas
    const dup = await comoCoordinador('post', '/entidades-aliadas')
      .send({ nombre: 'e2e serenazgo vecino', tipo: 'OTRA', contacto: 'x@y.z' })
      .expect(409);
    expect(dup.body).toMatchObject({
      message: 'Ya existe una entidad aliada con ese nombre',
    });

    await comoCoordinador('post', '/entidades-aliadas')
      .send({ nombre: 'E2E Tipo malo', tipo: 'EJERCITO', contacto: 'x@y.z' })
      .expect(400);

    const editada = await comoCoordinador('patch', `/entidades-aliadas/${id}`)
      .send({ contacto: '(084) 000-000' })
      .expect(200);
    expect(editada.body).toMatchObject({ contacto: '(084) 000-000' });

    await comoCoordinador('patch', `/entidades-aliadas/${id}/estado`)
      .send({ activo: false })
      .expect(200);

    // No se puede asignar a un instructor nuevo una entidad desactivada
    const res = await comoCoordinador('post', '/usuarios')
      .send({
        dni: '79980001',
        nombres: 'Instructor',
        apellidos: 'Entidad Inactiva',
        rol: 'INSTRUCTOR',
        password: 'Inicial2026!',
        entidadAliadaId: id,
      })
      .expect(400);
    expect(res.body).toMatchObject({
      message: 'La entidad aliada está desactivada',
    });

    const activas = await comoCoordinador(
      'get',
      '/entidades-aliadas?activo=true',
    ).expect(200);
    expect((activas.body as EntidadApi[]).some((e) => e.id === id)).toBe(false);

    await comoCoordinador('patch', `/entidades-aliadas/${id}/estado`)
      .send({ activo: true })
      .expect(200);
  });

  it('una entidad inexistente → 404', async () => {
    await comoCoordinador('patch', '/entidades-aliadas/999999')
      .send({ contacto: 'nadie@siscap.test' })
      .expect(404);
  });
});

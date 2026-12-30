/**
 * HU-02: endpoints de usuarios (ST-2.3, ST-2.6) y su protección por rol (ST-3.4).
 * Requieren PostgreSQL con el seed cargado (npm run seed).
 * Los usuarios de prueba usan DNI 7999xxxx y se borran al terminar.
 */
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { crearApp, DNI, Metodo, obtenerToken } from './utilidades-e2e';

interface UsuarioApi {
  id: number;
  dni: string;
  nombres: string;
  rol: string;
  activo: boolean;
  entidadAliada: { id: number; nombre: string } | null;
}

describe('Usuarios (e2e)', () => {
  let app: INestApplication<App>;
  let dataSource: DataSource;
  const tokens: Record<keyof typeof DNI, string> = {
    coordinador: '',
    instructor: '',
    serenazgo: '',
  };
  let idEntidadPnp: number;
  let idCoordinador: number;

  const api = () => request(app.getHttpServer());
  const comoCoordinador = (metodo: Metodo, ruta: string) =>
    api()[metodo](ruta).set('Authorization', `Bearer ${tokens.coordinador}`);

  const borrarDatosDePrueba = () =>
    dataSource.query("DELETE FROM usuarios WHERE dni LIKE '7999%'");

  beforeAll(async () => {
    app = await crearApp();
    dataSource = app.get(DataSource);
    await borrarDatosDePrueba();
    for (const rol of Object.keys(DNI) as (keyof typeof DNI)[]) {
      tokens[rol] = await obtenerToken(app, DNI[rol]);
    }
    const [pnp] = await dataSource.query<{ id: number }[]>(
      "SELECT id FROM entidades_aliadas WHERE tipo = 'PNP' AND activo LIMIT 1",
    );
    idEntidadPnp = pnp.id;
    const [coord] = await dataSource.query<{ id: number }[]>(
      'SELECT id FROM usuarios WHERE dni = $1',
      [DNI.coordinador],
    );
    idCoordinador = coord.id;
  });

  afterAll(async () => {
    await borrarDatosDePrueba();
    await app.close();
  });

  describe('protección por rol (ST-3.4)', () => {
    const endpoints: [Metodo, string][] = [
      ['get', '/usuarios'],
      ['get', '/usuarios/1'],
      ['post', '/usuarios'],
      ['patch', '/usuarios/1'],
      ['patch', '/usuarios/1/estado'],
    ];

    it.each(endpoints)('%s %s sin token → 401', async (metodo, ruta) => {
      await api()[metodo](ruta).send({}).expect(401);
    });

    it.each(
      endpoints.flatMap(([m, r]) => [
        [m, r, 'instructor'],
        [m, r, 'serenazgo'],
      ]) as [Metodo, string, 'instructor' | 'serenazgo'][],
    )('%s %s con token de %s → 403', async (metodo, ruta, rol) => {
      const res = await api()
        [metodo](ruta)
        .set('Authorization', `Bearer ${tokens[rol]}`)
        .send({})
        .expect(403);
      expect(res.body).toMatchObject({
        message: 'No tiene permisos para esta acción',
      });
    });
  });

  describe('listar y filtrar', () => {
    it('devuelve la lista paginada con el resumen', async () => {
      const res = await comoCoordinador('get', '/usuarios?porPagina=2').expect(
        200,
      );
      expect(res.body).toMatchObject({ pagina: 1, porPagina: 2 });
      expect(res.body.datos).toHaveLength(2);
      expect(res.body.total).toBeGreaterThanOrEqual(9);
      expect(res.body.resumen.total).toBe(
        res.body.resumen.activos + res.body.resumen.inactivos,
      );
    });

    it('filtra por rol, por estado y busca por nombre o DNI', async () => {
      const instructores = await comoCoordinador(
        'get',
        '/usuarios?rol=INSTRUCTOR&porPagina=100',
      ).expect(200);
      expect(
        (instructores.body.datos as UsuarioApi[]).every(
          (u) => u.rol === 'INSTRUCTOR' && u.entidadAliada !== null,
        ),
      ).toBe(true);

      const inactivos = await comoCoordinador(
        'get',
        '/usuarios?activo=false&porPagina=100',
      ).expect(200);
      expect(
        (inactivos.body.datos as UsuarioApi[]).map((u) => u.dni),
      ).toContain('70000004');

      const porNombre = await comoCoordinador(
        'get',
        '/usuarios?buscar=rosa',
      ).expect(200);
      expect((porNombre.body.datos as UsuarioApi[])[0].dni).toBe('70000003');

      const porDni = await comoCoordinador(
        'get',
        '/usuarios?buscar=70000002',
      ).expect(200);
      expect(porDni.body.total).toBe(1);
    });

    it('rechaza filtros inválidos con 400', async () => {
      await comoCoordinador('get', '/usuarios?rol=ADMIN').expect(400);
      await comoCoordinador('get', '/usuarios?activo=quizas').expect(400);
    });

    it('ninguna respuesta incluye la contraseña ni su hash', async () => {
      const res = await comoCoordinador(
        'get',
        '/usuarios?porPagina=100',
      ).expect(200);
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
    });
  });

  describe('registrar', () => {
    const nuevo = {
      dni: '79990001',
      nombres: 'Prueba',
      apellidos: 'Serenazgo E2E',
      rol: 'PARTICIPANTE',
      password: 'Inicial2026!',
    };

    it('registra un serenazgo → 201 sin exponer la contraseña', async () => {
      const res = await comoCoordinador('post', '/usuarios')
        .send(nuevo)
        .expect(201);
      expect(res.body).toMatchObject({
        dni: '79990001',
        rol: 'PARTICIPANTE',
        activo: true,
        entidadAliada: null,
      });
      expect(JSON.stringify(res.body)).not.toMatch(/password/i);
      // Puede iniciar sesión con su contraseña inicial
      await obtenerToken(app, nuevo.dni, nuevo.password);
    });

    it('DNI duplicado → 409 "El DNI ya está registrado"', async () => {
      const res = await comoCoordinador('post', '/usuarios')
        .send(nuevo)
        .expect(409);
      expect(res.body).toMatchObject({ message: 'El DNI ya está registrado' });
    });

    it('datos inválidos → 400', async () => {
      await comoCoordinador('post', '/usuarios')
        .send({ ...nuevo, dni: '123', password: 'corta' })
        .expect(400);
    });

    it('un instructor sin entidad aliada → 400', async () => {
      await comoCoordinador('post', '/usuarios')
        .send({ ...nuevo, dni: '79990002', rol: 'INSTRUCTOR' })
        .expect(400);
    });

    it('un instructor con entidad aliada → 201', async () => {
      const res = await comoCoordinador('post', '/usuarios')
        .send({
          ...nuevo,
          dni: '79990002',
          rol: 'INSTRUCTOR',
          entidadAliadaId: idEntidadPnp,
        })
        .expect(201);
      expect(res.body.entidadAliada).toMatchObject({ id: idEntidadPnp });
    });
  });

  describe('editar, desactivar y reactivar', () => {
    let id: number;

    beforeAll(async () => {
      const res = await comoCoordinador('post', '/usuarios')
        .send({
          dni: '79990010',
          nombres: 'Editable',
          apellidos: 'Prueba E2E',
          rol: 'PARTICIPANTE',
          password: 'Inicial2026!',
        })
        .expect(201);
      id = (res.body as UsuarioApi).id;
    });

    it('edita los datos y el rol', async () => {
      const res = await comoCoordinador('patch', `/usuarios/${id}`)
        .send({
          nombres: 'Editado',
          rol: 'INSTRUCTOR',
          entidadAliadaId: idEntidadPnp,
        })
        .expect(200);
      expect(res.body).toMatchObject({ nombres: 'Editado', rol: 'INSTRUCTOR' });
    });

    it('pasar a instructor sin entidad → 400; volver a serenazgo quita la entidad', async () => {
      const otro = await comoCoordinador('post', '/usuarios')
        .send({
          dni: '79990011',
          nombres: 'Sin',
          apellidos: 'Entidad E2E',
          rol: 'PARTICIPANTE',
          password: 'Inicial2026!',
        })
        .expect(201);
      await comoCoordinador(
        'patch',
        `/usuarios/${(otro.body as UsuarioApi).id}`,
      )
        .send({ rol: 'INSTRUCTOR' })
        .expect(400);

      const res = await comoCoordinador('patch', `/usuarios/${id}`)
        .send({ rol: 'PARTICIPANTE' })
        .expect(200);
      expect(res.body.entidadAliada).toBeNull();
    });

    it('cambiar a un DNI ya registrado → 409', async () => {
      await comoCoordinador('patch', `/usuarios/${id}`)
        .send({ dni: '70000003' })
        .expect(409);
    });

    it('al desactivar, la cuenta ya no puede iniciar sesión; al reactivar, sí', async () => {
      await comoCoordinador('patch', `/usuarios/${id}/estado`)
        .send({ activo: false })
        .expect(200);
      const res = await api()
        .post('/auth/login')
        .send({ dni: '79990010', password: 'Inicial2026!' })
        .expect(403);
      expect(res.body).toMatchObject({
        message: 'Cuenta desactivada, contacte a su coordinador',
      });

      await comoCoordinador('patch', `/usuarios/${id}/estado`)
        .send({ activo: true })
        .expect(200);
      await obtenerToken(app, '79990010', 'Inicial2026!');
    });

    it('el coordinador no puede desactivarse ni cambiarse el rol a sí mismo → 400', async () => {
      const res = await comoCoordinador(
        'patch',
        `/usuarios/${idCoordinador}/estado`,
      )
        .send({ activo: false })
        .expect(400);
      expect(res.body).toMatchObject({
        message: 'No puedes desactivar tu propia cuenta',
      });
      await comoCoordinador('patch', `/usuarios/${idCoordinador}`)
        .send({ rol: 'INSTRUCTOR', entidadAliadaId: idEntidadPnp })
        .expect(400);
    });

    it('un usuario inexistente → 404', async () => {
      await comoCoordinador('get', '/usuarios/999999').expect(404);
    });
  });
});

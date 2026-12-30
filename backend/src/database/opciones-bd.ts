import { join } from 'node:path';
import { DataSourceOptions } from 'typeorm';
import { EntidadAliada } from '../entidades-aliadas/entidad-aliada.entity';
import { Usuario } from '../usuarios/usuario.entity';

export const ENTIDADES = [Usuario, EntidadAliada];

/**
 * Conexión a PostgreSQL compartida por la API (AppModule) y por la CLI de
 * migraciones (data-source.ts). Las tablas se crean con migraciones,
 * no con synchronize (ST-2.2).
 */
export function opcionesBd(
  env: Record<string, string | undefined>,
): DataSourceOptions {
  const requerida = (clave: string) => {
    const valor = env[clave];
    if (!valor) throw new Error(`Falta la variable ${clave} en el .env`);
    return valor;
  };
  return {
    type: 'postgres',
    host: env.DB_HOST ?? 'localhost',
    port: Number(env.DB_PORT ?? 5432),
    username: requerida('DB_USERNAME'),
    password: requerida('DB_PASSWORD'),
    database: requerida('DB_NAME'),
    entities: ENTIDADES,
    migrations: [join(__dirname, 'migraciones', '*.js')],
    synchronize: false,
  };
}

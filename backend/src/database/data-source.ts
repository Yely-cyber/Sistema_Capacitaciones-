/**
 * DataSource para la CLI de TypeORM (migraciones).
 * Uso: npm run migration:run · npm run migration:generate -- src/database/migraciones/NombreDelCambio
 */
import { DataSource } from 'typeorm';
import { opcionesBd } from './opciones-bd';

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: se usan las variables del entorno
}

export default new DataSource(opcionesBd(process.env));

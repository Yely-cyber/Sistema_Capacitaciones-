import { QueryFailedError } from 'typeorm';

/** true si el error es una violación de UNIQUE de PostgreSQL. */
export function esViolacionUnica(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string } | undefined)?.code === '23505'
  );
}

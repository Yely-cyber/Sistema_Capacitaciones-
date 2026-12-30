import { Transform } from 'class-transformer';

/** Quita espacios al inicio y al final, y deja uno solo entre palabras. */
export const LimpiarTexto = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value,
  );

/** Convierte "true"/"false" de la URL en booleanos. */
export const ABooleano = () =>
  Transform(({ value }: { value: unknown }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  });

import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { LimpiarTexto } from '../../common/transformaciones';
import { Rol } from '../rol.enum';

/** Todos los campos son opcionales: solo se cambian los que se envían. */
export class ActualizarUsuarioDto {
  @IsOptional()
  @IsString({ message: 'El DNI debe ser texto' })
  @Matches(/^\d{8}$/, { message: 'El DNI debe tener exactamente 8 dígitos' })
  dni?: string;

  @IsOptional()
  @LimpiarTexto()
  @IsString({ message: 'Los nombres deben ser texto' })
  @Length(2, 100, {
    message: 'Los nombres deben tener entre 2 y 100 caracteres',
  })
  nombres?: string;

  @IsOptional()
  @LimpiarTexto()
  @IsString({ message: 'Los apellidos deben ser texto' })
  @Length(2, 100, {
    message: 'Los apellidos deben tener entre 2 y 100 caracteres',
  })
  apellidos?: string;

  @IsOptional()
  @IsEnum(Rol, {
    message: 'El rol debe ser COORDINADOR, INSTRUCTOR o PARTICIPANTE',
  })
  rol?: Rol;

  /** Restablece la contraseña (la define el coordinador). */
  @IsOptional()
  @IsString({ message: 'La contraseña debe ser texto' })
  @Length(8, 72, {
    message: 'La contraseña debe tener entre 8 y 72 caracteres',
  })
  password?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'La entidad aliada no es válida' })
  entidadAliadaId?: number;
}

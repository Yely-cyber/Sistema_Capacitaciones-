import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Matches,
  ValidateIf,
} from 'class-validator';
import { LimpiarTexto } from '../../common/transformaciones';
import { Rol } from '../rol.enum';

export class CrearUsuarioDto {
  @IsString({ message: 'El DNI debe ser texto' })
  @Matches(/^\d{8}$/, { message: 'El DNI debe tener exactamente 8 dígitos' })
  dni: string;

  @LimpiarTexto()
  @IsString({ message: 'Los nombres deben ser texto' })
  @Length(2, 100, {
    message: 'Los nombres deben tener entre 2 y 100 caracteres',
  })
  nombres: string;

  @LimpiarTexto()
  @IsString({ message: 'Los apellidos deben ser texto' })
  @Length(2, 100, {
    message: 'Los apellidos deben tener entre 2 y 100 caracteres',
  })
  apellidos: string;

  @IsEnum(Rol, {
    message: 'El rol debe ser COORDINADOR, INSTRUCTOR o PARTICIPANTE',
  })
  rol: Rol;

  /** Contraseña inicial que define el coordinador (se guarda cifrada). */
  @IsString({ message: 'La contraseña debe ser texto' })
  @Length(8, 72, {
    message: 'La contraseña debe tener entre 8 y 72 caracteres',
  })
  password: string;

  /** Obligatoria solo si el rol es INSTRUCTOR. */
  @ValidateIf((dto: CrearUsuarioDto) => dto.rol === Rol.INSTRUCTOR)
  @Type(() => Number)
  @IsInt({ message: 'La entidad aliada es obligatoria para los instructores' })
  entidadAliadaId?: number;

  @IsOptional()
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo?: boolean;
}

import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ABooleano, LimpiarTexto } from '../../common/transformaciones';
import { Rol } from '../rol.enum';

export class ListarUsuariosQuery {
  @IsOptional()
  @IsEnum(Rol, {
    message: 'El rol debe ser COORDINADOR, INSTRUCTOR o PARTICIPANTE',
  })
  rol?: Rol;

  @IsOptional()
  @ABooleano()
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo?: boolean;

  /** Busca por DNI o por nombre. */
  @IsOptional()
  @LimpiarTexto()
  @IsString()
  @MaxLength(100)
  buscar?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  porPagina: number = 10;
}

import { IsEnum, IsOptional, IsString, Length } from 'class-validator';
import { LimpiarTexto } from '../../common/transformaciones';
import { TipoEntidad } from '../tipo-entidad.enum';

export class ActualizarEntidadAliadaDto {
  @IsOptional()
  @LimpiarTexto()
  @IsString({ message: 'El nombre debe ser texto' })
  @Length(3, 150, { message: 'El nombre debe tener entre 3 y 150 caracteres' })
  nombre?: string;

  @IsOptional()
  @IsEnum(TipoEntidad, { message: 'El tipo debe ser PNP, BOMBEROS u OTRA' })
  tipo?: TipoEntidad;

  @IsOptional()
  @LimpiarTexto()
  @IsString({ message: 'El contacto debe ser texto' })
  @Length(3, 150, {
    message: 'El contacto institucional debe tener entre 3 y 150 caracteres',
  })
  contacto?: string;
}

import { IsBoolean, IsOptional } from 'class-validator';
import { ABooleano } from '../../common/transformaciones';

export class ListarEntidadesQuery {
  @IsOptional()
  @ABooleano()
  @IsBoolean({ message: 'activo debe ser true o false' })
  activo?: boolean;
}

import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { Roles } from '../auth/decorators/roles.decorator';
import { CambiarEstadoDto } from '../common/cambiar-estado.dto';
import { ActualizarEntidadAliadaDto } from './dto/actualizar-entidad-aliada.dto';
import { CrearEntidadAliadaDto } from './dto/crear-entidad-aliada.dto';
import { ListarEntidadesQuery } from './dto/listar-entidades.query';
import { EntidadesAliadasService } from './entidades-aliadas.service';

/** ST-2.3 / ST-3.4: solo el coordinador administra las entidades aliadas. */
@Roles('COORDINADOR')
@Controller('entidades-aliadas')
export class EntidadesAliadasController {
  constructor(private readonly entidadesService: EntidadesAliadasService) {}

  @Get()
  listar(@Query() query: ListarEntidadesQuery) {
    return this.entidadesService.listar(query.activo);
  }

  @Post()
  crear(@Body() dto: CrearEntidadAliadaDto) {
    return this.entidadesService.crear(dto);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarEntidadAliadaDto,
  ) {
    return this.entidadesService.actualizar(id, dto);
  }

  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CambiarEstadoDto,
  ) {
    return this.entidadesService.cambiarEstado(id, dto.activo);
  }
}

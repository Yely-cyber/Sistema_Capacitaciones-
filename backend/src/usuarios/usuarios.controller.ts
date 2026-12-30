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
import { UsuarioActual } from '../auth/decorators/usuario-actual.decorator';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado.interface';
import { CambiarEstadoDto } from '../common/cambiar-estado.dto';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { ListarUsuariosQuery } from './dto/listar-usuarios.query';
import { UsuariosService } from './usuarios.service';

/** ST-2.3 / ST-3.4: solo el coordinador administra las cuentas. */
@Roles('COORDINADOR')
@Controller('usuarios')
export class UsuariosController {
  constructor(private readonly usuariosService: UsuariosService) {}

  @Get()
  listar(@Query() query: ListarUsuariosQuery) {
    return this.usuariosService.listar(query);
  }

  @Get(':id')
  obtener(@Param('id', ParseIntPipe) id: number) {
    return this.usuariosService.obtener(id);
  }

  @Post()
  crear(@Body() dto: CrearUsuarioDto) {
    return this.usuariosService.crear(dto);
  }

  @Patch(':id')
  actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ActualizarUsuarioDto,
    @UsuarioActual() coordinador: UsuarioAutenticado,
  ) {
    return this.usuariosService.actualizar(id, dto, coordinador.id);
  }

  // La autoprotección usa el id del token, no un dato enviado por el cliente
  @Patch(':id/estado')
  cambiarEstado(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CambiarEstadoDto,
    @UsuarioActual() coordinador: UsuarioAutenticado,
  ) {
    return this.usuariosService.cambiarEstado(id, dto.activo, coordinador.id);
  }
}

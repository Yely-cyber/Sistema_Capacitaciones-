import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Usuario } from '../usuarios/usuario.entity';
import { EntidadAliada } from './entidad-aliada.entity';
import { EntidadesAliadasController } from './entidades-aliadas.controller';
import { EntidadesAliadasService } from './entidades-aliadas.service';

@Module({
  imports: [TypeOrmModule.forFeature([EntidadAliada, Usuario])],
  controllers: [EntidadesAliadasController],
  providers: [EntidadesAliadasService],
  exports: [EntidadesAliadasService],
})
export class EntidadesAliadasModule {}

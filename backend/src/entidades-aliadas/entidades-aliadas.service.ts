import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { esViolacionUnica } from '../common/errores-bd';
import { Usuario } from '../usuarios/usuario.entity';
import { ActualizarEntidadAliadaDto } from './dto/actualizar-entidad-aliada.dto';
import { CrearEntidadAliadaDto } from './dto/crear-entidad-aliada.dto';
import { EntidadAliada } from './entidad-aliada.entity';

export const MENSAJE_NOMBRE_DUPLICADO =
  'Ya existe una entidad aliada con ese nombre';

export interface EntidadAliadaRespuesta {
  id: number;
  nombre: string;
  tipo: EntidadAliada['tipo'];
  contacto: string;
  activo: boolean;
  instructores: number;
  instructoresActivos: number;
  creadoEn: Date;
  actualizadoEn: Date;
}

@Injectable()
export class EntidadesAliadasService {
  constructor(
    @InjectRepository(EntidadAliada)
    private readonly entidadesRepo: Repository<EntidadAliada>,
    @InjectRepository(Usuario)
    private readonly usuariosRepo: Repository<Usuario>,
  ) {}

  async listar(activo?: boolean): Promise<EntidadAliadaRespuesta[]> {
    const entidades = await this.entidadesRepo.find({
      where: activo === undefined ? {} : { activo },
      order: { nombre: 'ASC' },
    });

    // Cantidad de instructores por entidad (para la tabla de la web)
    const conteos = await this.usuariosRepo
      .createQueryBuilder('u')
      .select('u.entidad_aliada_id', 'entidadId')
      .addSelect('COUNT(*)', 'total')
      .addSelect('COUNT(*) FILTER (WHERE u.activo)', 'activos')
      .where('u.entidad_aliada_id IS NOT NULL')
      .groupBy('u.entidad_aliada_id')
      .getRawMany<{ entidadId: number; total: string; activos: string }>();
    const porEntidad = new Map(conteos.map((c) => [Number(c.entidadId), c]));

    return entidades.map((e) => ({
      id: e.id,
      nombre: e.nombre,
      tipo: e.tipo,
      contacto: e.contacto,
      activo: e.activo,
      creadoEn: e.creadoEn,
      actualizadoEn: e.actualizadoEn,
      instructores: Number(porEntidad.get(e.id)?.total ?? 0),
      instructoresActivos: Number(porEntidad.get(e.id)?.activos ?? 0),
    }));
  }

  async buscar(id: number): Promise<EntidadAliada> {
    const entidad = await this.entidadesRepo.findOneBy({ id });
    if (!entidad) {
      throw new NotFoundException('La entidad aliada no existe');
    }
    return entidad;
  }

  async crear(dto: CrearEntidadAliadaDto): Promise<EntidadAliada> {
    await this.validarNombreUnico(dto.nombre);
    return this.guardar(
      this.entidadesRepo.create({
        nombre: dto.nombre,
        tipo: dto.tipo,
        contacto: dto.contacto,
        activo: true,
      }),
    );
  }

  async actualizar(
    id: number,
    dto: ActualizarEntidadAliadaDto,
  ): Promise<EntidadAliada> {
    const entidad = await this.buscar(id);
    if (dto.nombre !== undefined) {
      await this.validarNombreUnico(dto.nombre, id);
    }
    return this.guardar(this.entidadesRepo.merge(entidad, dto));
  }

  /** Desactivación lógica: sus instructores conservan la relación. */
  async cambiarEstado(id: number, activo: boolean): Promise<EntidadAliada> {
    const entidad = await this.buscar(id);
    entidad.activo = activo;
    return this.entidadesRepo.save(entidad);
  }

  private async validarNombreUnico(nombre: string, excluirId?: number) {
    const existente = await this.entidadesRepo
      .createQueryBuilder('e')
      .where('LOWER(e.nombre) = LOWER(:nombre)', { nombre })
      .getOne();
    if (existente && existente.id !== excluirId) {
      throw new ConflictException(MENSAJE_NOMBRE_DUPLICADO);
    }
  }

  private async guardar(entidad: EntidadAliada): Promise<EntidadAliada> {
    try {
      return await this.entidadesRepo.save(entidad);
    } catch (error) {
      if (esViolacionUnica(error)) {
        throw new ConflictException(MENSAJE_NOMBRE_DUPLICADO);
      }
      throw error;
    }
  }
}

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { esViolacionUnica } from '../common/errores-bd';
import { EntidadesAliadasService } from '../entidades-aliadas/entidades-aliadas.service';
import { ActualizarUsuarioDto } from './dto/actualizar-usuario.dto';
import { CrearUsuarioDto } from './dto/crear-usuario.dto';
import { ListarUsuariosQuery } from './dto/listar-usuarios.query';
import { Rol } from './rol.enum';
import { aRespuesta, UsuarioRespuesta } from './usuario-respuesta';
import { Usuario } from './usuario.entity';

export const MENSAJE_DNI_DUPLICADO = 'El DNI ya está registrado';
const RONDAS_BCRYPT = 10;

export interface ListaUsuarios {
  datos: UsuarioRespuesta[];
  total: number;
  pagina: number;
  porPagina: number;
  /** Totales de todas las cuentas, sin filtros (tarjetas del panel). */
  resumen: { total: number; activos: number; inactivos: number };
}

@Injectable()
export class UsuariosService {
  constructor(
    @InjectRepository(Usuario)
    private readonly usuariosRepo: Repository<Usuario>,
    private readonly entidadesService: EntidadesAliadasService,
  ) {}

  /** Busca por DNI incluyendo el hash de la contraseña (solo para login). */
  findByDniConPassword(dni: string): Promise<Usuario | null> {
    return this.usuariosRepo
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.dni = :dni', { dni })
      .getOne();
  }

  findById(id: number): Promise<Usuario | null> {
    return this.usuariosRepo.findOneBy({ id });
  }

  async listar(query: ListarUsuariosQuery): Promise<ListaUsuarios> {
    const { rol, activo, buscar, pagina, porPagina } = query;
    const qb = this.usuariosRepo
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.entidadAliada', 'e')
      .orderBy('u.apellidos', 'ASC')
      .addOrderBy('u.nombres', 'ASC')
      .skip((pagina - 1) * porPagina)
      .take(porPagina);

    if (rol) qb.andWhere('u.rol = :rol', { rol });
    if (activo !== undefined) qb.andWhere('u.activo = :activo', { activo });
    if (buscar) {
      qb.andWhere(
        "(u.dni LIKE :prefijo OR (u.nombres || ' ' || u.apellidos) ILIKE :texto)",
        { prefijo: `${buscar}%`, texto: `%${buscar}%` },
      );
    }

    const [usuarios, total] = await qb.getManyAndCount();
    const [todos, activos] = await Promise.all([
      this.usuariosRepo.count(),
      this.usuariosRepo.countBy({ activo: true }),
    ]);

    return {
      datos: usuarios.map(aRespuesta),
      total,
      pagina,
      porPagina,
      resumen: { total: todos, activos, inactivos: todos - activos },
    };
  }

  async obtener(id: number): Promise<UsuarioRespuesta> {
    return aRespuesta(await this.buscarConEntidad(id));
  }

  async crear(dto: CrearUsuarioDto): Promise<UsuarioRespuesta> {
    await this.validarDniUnico(dto.dni);
    const entidadAliadaId = await this.resolverEntidad(
      dto.rol,
      dto.entidadAliadaId,
    );

    const usuario = this.usuariosRepo.create({
      dni: dto.dni,
      nombres: dto.nombres,
      apellidos: dto.apellidos,
      rol: dto.rol,
      activo: dto.activo ?? true,
      entidadAliadaId,
      passwordHash: await bcrypt.hash(dto.password, RONDAS_BCRYPT),
    });
    const { id } = await this.guardar(usuario);
    return this.obtener(id);
  }

  async actualizar(
    id: number,
    dto: ActualizarUsuarioDto,
    idCoordinador: number,
  ): Promise<UsuarioRespuesta> {
    const usuario = await this.buscarConEntidad(id);

    if (
      id === idCoordinador &&
      dto.rol !== undefined &&
      dto.rol !== usuario.rol
    ) {
      throw new BadRequestException('No puedes cambiar tu propio rol');
    }
    if (dto.dni !== undefined && dto.dni !== usuario.dni) {
      await this.validarDniUnico(dto.dni);
      usuario.dni = dto.dni;
    }
    if (dto.nombres !== undefined) usuario.nombres = dto.nombres;
    if (dto.apellidos !== undefined) usuario.apellidos = dto.apellidos;
    if (dto.rol !== undefined) usuario.rol = dto.rol;
    if (dto.password !== undefined) {
      usuario.passwordHash = await bcrypt.hash(dto.password, RONDAS_BCRYPT);
    }

    usuario.entidadAliadaId = await this.resolverEntidad(
      usuario.rol,
      dto.entidadAliadaId ?? usuario.entidadAliadaId ?? undefined,
      usuario.entidadAliadaId,
    );
    usuario.entidadAliada = null; // se recarga desde entidadAliadaId

    await this.guardar(usuario);
    return this.obtener(id);
  }

  /** Desactivación lógica: el registro y su historial se conservan. */
  async cambiarEstado(
    id: number,
    activo: boolean,
    idCoordinador: number,
  ): Promise<UsuarioRespuesta> {
    if (id === idCoordinador && !activo) {
      throw new BadRequestException('No puedes desactivar tu propia cuenta');
    }
    const usuario = await this.buscarConEntidad(id);
    usuario.activo = activo;
    await this.usuariosRepo.save(usuario);
    return this.obtener(id);
  }

  private async buscarConEntidad(id: number): Promise<Usuario> {
    const usuario = await this.usuariosRepo.findOne({
      where: { id },
      relations: { entidadAliada: true },
    });
    if (!usuario) throw new NotFoundException('El usuario no existe');
    return usuario;
  }

  private async validarDniUnico(dni: string) {
    if (await this.usuariosRepo.existsBy({ dni })) {
      throw new ConflictException(MENSAJE_DNI_DUPLICADO);
    }
  }

  /**
   * La entidad aliada es obligatoria para instructores y no aplica a los
   * demás roles. Una entidad desactivada no se puede asignar (salvo que ya
   * estuviera asignada).
   */
  private async resolverEntidad(
    rol: Rol,
    entidadAliadaId: number | undefined,
    entidadActualId: number | null = null,
  ): Promise<number | null> {
    if (rol !== Rol.INSTRUCTOR) return null;
    if (entidadAliadaId === undefined) {
      throw new BadRequestException(
        'La entidad aliada es obligatoria para los instructores',
      );
    }
    const entidad = await this.entidadesService
      .buscar(entidadAliadaId)
      .catch(() => {
        throw new BadRequestException('La entidad aliada no existe');
      });
    if (!entidad.activo && entidad.id !== entidadActualId) {
      throw new BadRequestException('La entidad aliada está desactivada');
    }
    return entidad.id;
  }

  private async guardar(usuario: Usuario): Promise<Usuario> {
    try {
      return await this.usuariosRepo.save(usuario);
    } catch (error) {
      if (esViolacionUnica(error)) {
        throw new ConflictException(MENSAJE_DNI_DUPLICADO);
      }
      throw error;
    }
  }
}

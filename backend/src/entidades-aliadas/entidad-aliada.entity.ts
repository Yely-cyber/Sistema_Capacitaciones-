import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { TipoEntidad } from './tipo-entidad.enum';

/** Institución que dicta capacitaciones (PNP, Bomberos, etc.). */
@Entity('entidades_aliadas')
export class EntidadAliada {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 150, unique: true })
  nombre: string;

  @Column({ type: 'enum', enum: TipoEntidad, enumName: 'tipo_entidad' })
  tipo: TipoEntidad;

  /** Contacto institucional (teléfono o correo de la institución). */
  @Column({ type: 'varchar', length: 150 })
  contacto: string;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}

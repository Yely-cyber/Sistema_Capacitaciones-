import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { EntidadAliada } from '../entidades-aliadas/entidad-aliada.entity';
import { Rol } from './rol.enum';

@Entity('usuarios')
export class Usuario {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'char', length: 8, unique: true })
  dni: string;

  @Column({ type: 'varchar', length: 100 })
  nombres: string;

  @Column({ type: 'varchar', length: 100 })
  apellidos: string;

  // select: false → el hash nunca sale en consultas normales
  @Column({
    name: 'password_hash',
    type: 'varchar',
    length: 100,
    select: false,
  })
  passwordHash: string;

  @Column({ type: 'enum', enum: Rol, enumName: 'rol_usuario' })
  rol: Rol;

  @Column({ type: 'boolean', default: true })
  activo: boolean;

  /** Obligatoria para instructores; vacía para coordinador y serenazgo. */
  @Column({ name: 'entidad_aliada_id', type: 'int', nullable: true })
  entidadAliadaId: number | null;

  @ManyToOne(() => EntidadAliada, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'entidad_aliada_id' })
  entidadAliada: EntidadAliada | null;

  @CreateDateColumn({ name: 'creado_en', type: 'timestamptz' })
  creadoEn: Date;

  @UpdateDateColumn({ name: 'actualizado_en', type: 'timestamptz' })
  actualizadoEn: Date;
}

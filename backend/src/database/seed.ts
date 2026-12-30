/**
 * Seed de datos ficticios para desarrollo (ST-1.2 y ST-2.2).
 * Uso: npm run seed
 * Se puede ejecutar varias veces: no duplica entidades (por nombre) ni usuarios (por DNI).
 * Ningún dato corresponde a personas reales (Ley N.º 29733).
 */
import { NestFactory } from '@nestjs/core';
import { getRepositoryToken } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { AppModule } from '../app.module';
import { EntidadAliada } from '../entidades-aliadas/entidad-aliada.entity';
import { TipoEntidad } from '../entidades-aliadas/tipo-entidad.enum';
import { Rol } from '../usuarios/rol.enum';
import { Usuario } from '../usuarios/usuario.entity';

const ENTIDADES_SEED = [
  {
    clave: 'PNP',
    nombre: 'Comisaría PNP de Oropesa (demo)',
    tipo: TipoEntidad.PNP,
    contacto: 'comisaria.demo@siscap.test',
  },
  {
    clave: 'BOMBEROS',
    nombre: 'Compañía de Bomberos Voluntarios (demo)',
    tipo: TipoEntidad.BOMBEROS,
    contacto: 'bomberos.demo@siscap.test',
  },
] as const;

type ClaveEntidad = (typeof ENTIDADES_SEED)[number]['clave'];

interface UsuarioSeed {
  dni: string;
  nombres: string;
  apellidos: string;
  rol: Rol;
  activo: boolean;
  entidad?: ClaveEntidad;
}

// 1 coordinador, 2 instructores, 5 serenazgos y 1 cuenta desactivada
const USUARIOS_SEED: UsuarioSeed[] = [
  {
    dni: '70000001',
    nombres: 'Carla',
    apellidos: 'Quispe Demo',
    rol: Rol.COORDINADOR,
    activo: true,
  },
  {
    dni: '70000002',
    nombres: 'Mario',
    apellidos: 'Huamán Demo',
    rol: Rol.INSTRUCTOR,
    activo: true,
    entidad: 'PNP',
  },
  {
    dni: '70000005',
    nombres: 'Elena',
    apellidos: 'Ccori Demo',
    rol: Rol.INSTRUCTOR,
    activo: true,
    entidad: 'BOMBEROS',
  },
  {
    dni: '70000003',
    nombres: 'Rosa',
    apellidos: 'Mamani Demo',
    rol: Rol.PARTICIPANTE,
    activo: true,
  },
  {
    dni: '70000006',
    nombres: 'Jorge',
    apellidos: 'Apaza Demo',
    rol: Rol.PARTICIPANTE,
    activo: true,
  },
  {
    dni: '70000007',
    nombres: 'Ana',
    apellidos: 'Huillca Demo',
    rol: Rol.PARTICIPANTE,
    activo: true,
  },
  {
    dni: '70000008',
    nombres: 'Pedro',
    apellidos: 'Puma Demo',
    rol: Rol.PARTICIPANTE,
    activo: true,
  },
  {
    dni: '70000009',
    nombres: 'Lucía',
    apellidos: 'Vargas Demo',
    rol: Rol.PARTICIPANTE,
    activo: true,
  },
  {
    dni: '70000004',
    nombres: 'Luis',
    apellidos: 'Condori Demo',
    rol: Rol.PARTICIPANTE,
    activo: false,
  },
];

async function seed() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error'],
  });
  const entidadesRepo = app.get<Repository<EntidadAliada>>(
    getRepositoryToken(EntidadAliada),
  );
  const usuariosRepo = app.get<Repository<Usuario>>(
    getRepositoryToken(Usuario),
  );

  const idsEntidad = new Map<ClaveEntidad, number>();
  for (const { clave, ...datos } of ENTIDADES_SEED) {
    let entidad = await entidadesRepo.findOneBy({ nombre: datos.nombre });
    if (entidad) {
      console.log(`= Entidad "${datos.nombre}" ya existe`);
    } else {
      entidad = await entidadesRepo.save(entidadesRepo.create(datos));
      console.log(`+ Entidad "${datos.nombre}" creada`);
    }
    idsEntidad.set(clave, entidad.id);
  }

  const password = process.env.SEED_PASSWORD ?? 'Siscap2026!';
  const passwordHash = await bcrypt.hash(password, 10);

  for (const { entidad, ...datos } of USUARIOS_SEED) {
    if (await usuariosRepo.existsBy({ dni: datos.dni })) {
      console.log(`= ${datos.dni} (${datos.rol}) ya existe`);
      continue;
    }
    await usuariosRepo.save(
      usuariosRepo.create({
        ...datos,
        passwordHash,
        entidadAliadaId: entidad ? idsEntidad.get(entidad) : null,
      }),
    );
    console.log(
      `+ ${datos.dni} (${datos.rol}${datos.activo ? '' : ', desactivado'}) creado`,
    );
  }

  await app.close();
}

seed().catch((error) => {
  console.error('Error en el seed:', error);
  process.exit(1);
});

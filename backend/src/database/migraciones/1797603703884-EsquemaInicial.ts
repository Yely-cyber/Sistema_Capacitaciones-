import { MigrationInterface, QueryRunner } from 'typeorm';

export class EsquemaInicial1797603703884 implements MigrationInterface {
  name = 'EsquemaInicial1797603703884';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."tipo_entidad" AS ENUM('PNP', 'BOMBEROS', 'OTRA')`,
    );
    await queryRunner.query(
      `CREATE TABLE "entidades_aliadas" ("id" SERIAL NOT NULL, "nombre" character varying(150) NOT NULL, "tipo" "public"."tipo_entidad" NOT NULL, "contacto" character varying(150) NOT NULL, "activo" boolean NOT NULL DEFAULT true, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_f974d25edb2f8cfdc0e68ff2e9c" UNIQUE ("nombre"), CONSTRAINT "PK_9002b98f84c6bc5315edcb32ba2" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."rol_usuario" AS ENUM('COORDINADOR', 'INSTRUCTOR', 'PARTICIPANTE')`,
    );
    await queryRunner.query(
      `CREATE TABLE "usuarios" ("id" SERIAL NOT NULL, "dni" character(8) NOT NULL, "nombres" character varying(100) NOT NULL, "apellidos" character varying(100) NOT NULL, "password_hash" character varying(100) NOT NULL, "rol" "public"."rol_usuario" NOT NULL, "activo" boolean NOT NULL DEFAULT true, "entidad_aliada_id" integer, "creado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "actualizado_en" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "UQ_3fd196cb306bed4b2a2e7c34154" UNIQUE ("dni"), CONSTRAINT "PK_d7281c63c176e152e4c531594a8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "usuarios" ADD CONSTRAINT "FK_e6ede74a6133abb4288af51d30b" FOREIGN KEY ("entidad_aliada_id") REFERENCES "entidades_aliadas"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "usuarios" DROP CONSTRAINT "FK_e6ede74a6133abb4288af51d30b"`,
    );
    await queryRunner.query(`DROP TABLE "usuarios"`);
    await queryRunner.query(`DROP TYPE "public"."rol_usuario"`);
    await queryRunner.query(`DROP TABLE "entidades_aliadas"`);
    await queryRunner.query(`DROP TYPE "public"."tipo_entidad"`);
  }
}

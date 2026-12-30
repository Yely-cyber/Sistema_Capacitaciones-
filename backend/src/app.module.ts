import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { opcionesBd } from './database/opciones-bd';
import { EntidadesAliadasModule } from './entidades-aliadas/entidades-aliadas.module';
import { UsuariosModule } from './usuarios/usuarios.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({
      useFactory: () => ({
        ...opcionesBd(process.env),
        // Al iniciar la API se aplican las migraciones pendientes
        migrationsRun: true,
      }),
    }),
    UsuariosModule,
    EntidadesAliadasModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

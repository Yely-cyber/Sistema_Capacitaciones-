import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private readonly usuariosService: UsuariosService,
    private readonly jwtService: JwtService,
  ) {}

  async login({ dni, password }: LoginDto) {
    const usuario = await this.usuariosService.findByDniConPassword(dni);

    // Mismo mensaje si no existe el DNI o si la contraseña es incorrecta
    const passwordValida =
      usuario !== null &&
      (await bcrypt.compare(password, usuario.passwordHash));
    if (!usuario || !passwordValida) {
      throw new UnauthorizedException('DNI o contraseña incorrectos');
    }

    if (!usuario.activo) {
      throw new ForbiddenException(
        'Cuenta desactivada, contacte a su coordinador',
      );
    }

    const payload: JwtPayload = {
      sub: usuario.id,
      dni: usuario.dni,
      rol: usuario.rol,
    };

    return {
      access_token: await this.jwtService.signAsync(payload),
      usuario: { nombres: usuario.nombres, rol: usuario.rol },
    };
  }
}

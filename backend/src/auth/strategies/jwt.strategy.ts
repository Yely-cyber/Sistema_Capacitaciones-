import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UsuariosService } from '../../usuarios/usuarios.service';
import { JwtPayload } from '../jwt-payload.interface';
import { UsuarioAutenticado } from '../usuario-autenticado.interface';

export const MENSAJE_SESION_INVALIDA = 'Sesión no válida o expirada';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    private readonly usuariosService: UsuariosService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /**
   * Se ejecuta solo si la firma y el vencimiento son válidos.
   * Se consulta la BD en cada petición para que una cuenta desactivada
   * pierda el acceso de inmediato, aunque su token no haya vencido.
   */
  async validate(payload: JwtPayload): Promise<UsuarioAutenticado> {
    const usuario = await this.usuariosService.findById(payload.sub);
    if (!usuario || !usuario.activo) {
      throw new UnauthorizedException(MENSAJE_SESION_INVALIDA);
    }
    return {
      id: usuario.id,
      dni: usuario.dni,
      nombres: usuario.nombres,
      rol: usuario.rol,
    };
  }
}

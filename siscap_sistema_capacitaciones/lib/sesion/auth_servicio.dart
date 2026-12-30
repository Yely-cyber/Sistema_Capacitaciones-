import '../api/api_cliente.dart';
import 'sesion_servicio.dart';
import 'usuario_sesion.dart';

class AuthServicio {
  AuthServicio(this._api, this._sesion);

  final ApiCliente _api;
  final SesionServicio _sesion;

  static const mensajeSoloSerenazgo =
      'La app móvil es solo para el personal de serenazgo. '
      'Coordinadores e instructores ingresan desde la plataforma web.';

  /// Lanza [ApiExcepcion] con el mensaje para mostrar si algo falla.
  Future<void> iniciarSesion({
    required String dni,
    required String password,
    required bool recordar,
  }) async {
    final datos =
        await _api.post('/auth/login', {'dni': dni, 'password': password})
            as Map<String, dynamic>;
    final usuario = UsuarioSesion.fromJson(
      datos['usuario'] as Map<String, dynamic>,
    );
    if (!usuario.esParticipante) {
      throw const ApiExcepcion(mensajeSoloSerenazgo, statusCode: 403);
    }
    await _sesion.iniciar(
      token: datos['access_token'] as String,
      usuario: usuario,
      recordar: recordar,
    );
  }

  Future<void> cerrarSesion() => _sesion.cerrar();
}

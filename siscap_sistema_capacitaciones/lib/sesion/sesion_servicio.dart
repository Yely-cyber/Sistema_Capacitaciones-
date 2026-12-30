import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'almacen_sesion.dart';
import 'usuario_sesion.dart';

/// Estado de la sesión de toda la app. La interfaz escucha sus cambios:
/// con sesión muestra el inicio; sin sesión, el login.
class SesionServicio extends ChangeNotifier {
  SesionServicio(this._almacen);

  final AlmacenSesion _almacen;
  String? _token;
  UsuarioSesion? _usuario;
  bool _sesionExpirada = false;

  String? get token => _token;
  UsuarioSesion? get usuario => _usuario;
  bool get activa => _token != null && _usuario != null;

  /// true si la última sesión terminó por expiración: el login muestra el aviso.
  bool get sesionExpirada => _sesionExpirada;

  /// Al abrir la app: recupera la sesión guardada si el token sigue vigente.
  Future<void> cargar() async {
    try {
      final texto = await _almacen.leer();
      if (texto == null) return;
      final datos = jsonDecode(texto) as Map<String, dynamic>;
      final token = datos['token'] as String;
      if (tokenVencido(token)) {
        await _almacen.borrar();
        return;
      }
      _token = token;
      _usuario = UsuarioSesion.fromJson(
        datos['usuario'] as Map<String, dynamic>,
      );
      notifyListeners();
    } catch (_) {
      // Datos dañados o ilegibles: se empieza sin sesión
      try {
        await _almacen.borrar();
      } catch (_) {}
    }
  }

  /// [recordar]: guarda la sesión cifrada para no volver a iniciar sesión.
  /// Si es false, la sesión dura solo mientras la app esté abierta.
  Future<void> iniciar({
    required String token,
    required UsuarioSesion usuario,
    required bool recordar,
  }) async {
    if (recordar) {
      await _almacen.guardar(
        jsonEncode({'token': token, 'usuario': usuario.toJson()}),
      );
    } else {
      await _almacen.borrar();
    }
    _token = token;
    _usuario = usuario;
    _sesionExpirada = false;
    notifyListeners();
  }

  /// [expirada]: true cuando la API rechazó el token o este venció.
  Future<void> cerrar({bool expirada = false}) async {
    _token = null;
    _usuario = null;
    _sesionExpirada = expirada;
    notifyListeners();
    await _almacen.borrar();
  }

  /// Cierra la sesión si el token venció (por ejemplo, al volver a la app).
  Future<void> verificarVencimiento() async {
    final token = _token;
    if (token != null && tokenVencido(token)) {
      await cerrar(expirada: true);
    }
  }
}

/// Lee el campo exp del JWT sin verificar la firma (la API sí la verifica).
bool tokenVencido(String token, {DateTime? ahora}) {
  try {
    final payload = token.split('.')[1];
    final datos =
        jsonDecode(utf8.decode(base64Url.decode(base64Url.normalize(payload))))
            as Map<String, dynamic>;
    final exp = datos['exp'];
    if (exp is! int) return false;
    final vence = DateTime.fromMillisecondsSinceEpoch(exp * 1000);
    return !vence.isAfter(ahora ?? DateTime.now());
  } catch (_) {
    return true;
  }
}

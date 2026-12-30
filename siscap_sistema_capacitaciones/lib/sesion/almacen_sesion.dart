import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Dónde se guarda la sesión. Se usa una interfaz para poder probar sin el celular.
abstract interface class AlmacenSesion {
  Future<String?> leer();
  Future<void> guardar(String valor);
  Future<void> borrar();
}

/// Guarda la sesión cifrada con Android Keystore (nunca en SharedPreferences).
class AlmacenSeguro implements AlmacenSesion {
  AlmacenSeguro([FlutterSecureStorage? storage])
    : _storage = storage ?? const FlutterSecureStorage();

  static const _clave = 'siscap_sesion';
  final FlutterSecureStorage _storage;

  @override
  Future<String?> leer() => _storage.read(key: _clave);

  @override
  Future<void> guardar(String valor) =>
      _storage.write(key: _clave, value: valor);

  @override
  Future<void> borrar() => _storage.delete(key: _clave);
}

/// Solo para pruebas.
class AlmacenEnMemoria implements AlmacenSesion {
  String? valor;

  @override
  Future<String?> leer() async => valor;

  @override
  Future<void> guardar(String nuevo) async {
    valor = nuevo;
  }

  @override
  Future<void> borrar() async {
    valor = null;
  }
}

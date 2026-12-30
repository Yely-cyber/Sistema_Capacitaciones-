import 'dart:convert';

import 'package:http/http.dart' as http;

import '../config.dart';
import '../sesion/sesion_servicio.dart';

/// Error de la API con un mensaje listo para mostrar al usuario.
class ApiExcepcion implements Exception {
  const ApiExcepcion(this.mensaje, {this.statusCode});

  final String mensaje;
  final int? statusCode;

  @override
  String toString() => mensaje;
}

/// Cliente HTTP único de la app. Usarlo siempre en lugar de http directo:
/// agrega el token y, ante un 401, cierra la sesión y vuelve al login.
class ApiCliente {
  ApiCliente({required this.sesion, http.Client? cliente, String? baseUrl})
    : _http = cliente ?? http.Client(),
      _baseUrl = baseUrl ?? apiUrl;

  final SesionServicio sesion;
  final http.Client _http;
  final String _baseUrl;

  static const _tiempoLimite = Duration(seconds: 15);
  static const mensajeSinConexion =
      'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.';
  static const mensajeSesionExpirada =
      'Tu sesión expiró. Vuelve a iniciar sesión.';

  Future<dynamic> get(String ruta) => _enviar('GET', ruta);

  Future<dynamic> post(String ruta, Map<String, dynamic> cuerpo) =>
      _enviar('POST', ruta, cuerpo);

  Future<dynamic> _enviar(
    String metodo,
    String ruta, [
    Map<String, dynamic>? cuerpo,
  ]) async {
    final peticion = http.Request(metodo, Uri.parse('$_baseUrl$ruta'));
    peticion.headers['Content-Type'] = 'application/json';
    final token = sesion.token;
    if (token != null) {
      peticion.headers['Authorization'] = 'Bearer $token';
    }
    if (cuerpo != null) {
      peticion.body = jsonEncode(cuerpo);
    }

    final respuesta = await _ejecutar(peticion);
    final datos = _decodificar(respuesta.body);

    if (respuesta.statusCode >= 200 && respuesta.statusCode < 300) {
      return datos;
    }

    // El 401 del login es "DNI o contraseña incorrectos", no una sesión vencida
    final esLogin = ruta.startsWith('/auth/login');
    if (respuesta.statusCode == 401 && !esLogin) {
      await sesion.cerrar(expirada: true);
      throw const ApiExcepcion(mensajeSesionExpirada, statusCode: 401);
    }

    throw ApiExcepcion(
      _mensajeDeError(datos) ??
          'Ocurrió un error (código ${respuesta.statusCode}).',
      statusCode: respuesta.statusCode,
    );
  }

  Future<http.Response> _ejecutar(http.Request peticion) async {
    try {
      final flujo = await _http.send(peticion).timeout(_tiempoLimite);
      return await http.Response.fromStream(flujo).timeout(_tiempoLimite);
    } catch (_) {
      throw const ApiExcepcion(mensajeSinConexion);
    }
  }

  static dynamic _decodificar(String cuerpo) {
    if (cuerpo.isEmpty) return null;
    try {
      return jsonDecode(cuerpo);
    } catch (_) {
      return null;
    }
  }

  /// NestJS responde { message: "texto" } o { message: ["texto", ...] }.
  static String? _mensajeDeError(dynamic datos) {
    if (datos is! Map<String, dynamic>) return null;
    final mensaje = datos['message'];
    if (mensaje is String) return mensaje;
    if (mensaje is List) return mensaje.join('. ');
    return null;
  }
}

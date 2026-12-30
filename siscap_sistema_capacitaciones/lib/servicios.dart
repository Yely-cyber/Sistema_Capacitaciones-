import 'package:http/http.dart' as http;

import 'api/api_cliente.dart';
import 'sesion/almacen_sesion.dart';
import 'sesion/auth_servicio.dart';
import 'sesion/sesion_servicio.dart';

/// Servicios compartidos por todas las pantallas.
class Servicios {
  Servicios._(this.sesion, this.api) : auth = AuthServicio(api, sesion);

  /// En las pruebas se pasan un almacén en memoria y un cliente HTTP falso.
  factory Servicios.crear({AlmacenSesion? almacen, http.Client? cliente}) {
    final sesion = SesionServicio(almacen ?? AlmacenSeguro());
    return Servicios._(sesion, ApiCliente(sesion: sesion, cliente: cliente));
  }

  final SesionServicio sesion;
  final ApiCliente api;
  final AuthServicio auth;
}

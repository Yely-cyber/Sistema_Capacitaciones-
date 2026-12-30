// Pruebas de ST-1.5 (login móvil) y ST-3.2 (protección de pantallas en el móvil).
// Usan una API falsa y un almacén en memoria: no necesitan backend ni celular.
import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:material_ui/material_ui.dart';
import 'package:siscap_sistema_capacitaciones/app.dart';
import 'package:siscap_sistema_capacitaciones/servicios.dart';
import 'package:siscap_sistema_capacitaciones/sesion/almacen_sesion.dart';
import 'package:siscap_sistema_capacitaciones/sesion/sesion_servicio.dart';

const passwordValida = 'Siscap2026!';

String tokenFalso({required Duration vence}) {
  String parte(Map<String, dynamic> datos) =>
      base64Url.encode(utf8.encode(jsonEncode(datos))).replaceAll('=', '');
  final exp = DateTime.now().add(vence).millisecondsSinceEpoch ~/ 1000;
  return '${parte({'alg': 'HS256', 'typ': 'JWT'})}.'
      '${parte({'sub': 3, 'dni': '70000003', 'rol': 'PARTICIPANTE', 'exp': exp})}.'
      'firma';
}

http.Response respuestaJson(Object cuerpo, int status) => http.Response(
  jsonEncode(cuerpo),
  status,
  headers: {'content-type': 'application/json; charset=utf-8'},
);

/// Simula la API de SISCAP.
MockClient apiFalsa({String rol = 'PARTICIPANTE', bool perfilValido = true}) =>
    MockClient((peticion) async {
      switch (peticion.url.path) {
        case '/auth/login':
          final datos = jsonDecode(peticion.body) as Map<String, dynamic>;
          if (datos['password'] != passwordValida) {
            return respuestaJson({
              'message': 'DNI o contraseña incorrectos',
              'statusCode': 401,
            }, 401);
          }
          return respuestaJson({
            'access_token': tokenFalso(vence: const Duration(hours: 8)),
            'usuario': {'nombres': 'Rosa', 'rol': rol},
          }, 200);
        case '/auth/perfil':
          if (!perfilValido ||
              peticion.headers['Authorization']?.startsWith('Bearer ') != true) {
            return respuestaJson({
              'message': 'Sesión no válida o expirada',
              'statusCode': 401,
            }, 401);
          }
          return respuestaJson({
            'id': 3,
            'dni': '70000003',
            'nombres': 'Rosa',
            'rol': 'PARTICIPANTE',
          }, 200);
        default:
          return respuestaJson({'message': 'No encontrado'}, 404);
      }
    });

Future<Servicios> montarApp(
  WidgetTester tester, {
  MockClient? cliente,
  AlmacenEnMemoria? almacen,
}) async {
  final servicios = Servicios.crear(
    almacen: almacen ?? AlmacenEnMemoria(),
    cliente: cliente ?? apiFalsa(),
  );
  await servicios.sesion.cargar();
  await tester.pumpWidget(SiscapApp(servicios: servicios));
  await tester.pumpAndSettle();
  return servicios;
}

Future<void> iniciarSesion(
  WidgetTester tester, {
  String dni = '70000003',
  String password = passwordValida,
  bool recordar = false,
}) async {
  await tester.enterText(find.byKey(const Key('campo-dni')), dni);
  await tester.enterText(find.byKey(const Key('campo-password')), password);
  if (recordar) {
    final check = find.byKey(const Key('check-recordarme'));
    await tester.ensureVisible(check);
    await tester.tap(check);
    await tester.pump();
  }
  final boton = find.byKey(const Key('boton-ingresar'));
  await tester.ensureVisible(boton);
  await tester.tap(boton);
  await tester.pumpAndSettle();
}

void main() {
  group('Login móvil (ST-1.5)', () {
    testWidgets('sin sesión se muestra el login', (tester) async {
      await montarApp(tester);
      expect(find.text('Bienvenido de nuevo'), findsOneWidget);
      expect(find.text('Iniciar sesión'), findsOneWidget);
    });

    testWidgets('valida los campos antes de llamar a la API', (tester) async {
      var llamadas = 0;
      await montarApp(
        tester,
        cliente: MockClient((_) async {
          llamadas++;
          return respuestaJson({}, 500);
        }),
      );

      final boton = find.byKey(const Key('boton-ingresar'));
      await tester.ensureVisible(boton);
      await tester.tap(boton);
      await tester.pumpAndSettle();
      expect(find.text('Ingresa tu número de DNI'), findsOneWidget);
            expect(find.text('La contraseña es obligatoria'), findsOneWidget);

      await tester.enterText(find.byKey(const Key('campo-dni')), '12ab34');
      await tester.ensureVisible(boton);
      await tester.tap(boton);
      await tester.pumpAndSettle();
      expect(find.text('1234'), findsOneWidget); // solo acepta dígitos
      expect(find.text('El DNI debe tener 8 dígitos'), findsOneWidget);
      expect(llamadas, 0);
    });

    testWidgets('el serenazgo inicia sesión y llega a su inicio', (
      tester,
    ) async {
      final almacen = AlmacenEnMemoria();
      await montarApp(tester, almacen: almacen);
      await iniciarSesion(tester);

      expect(find.text('Hola, Rosa'), findsOneWidget);
      expect(find.text('Sesión verificada · DNI 70000003'), findsOneWidget);
      // Sin "Recordarme", no se guarda nada en el celular
      expect(almacen.valor, isNull);
    });

    testWidgets('con "Recordarme" la sesión se mantiene al reabrir la app', (
      tester,
    ) async {
      final almacen = AlmacenEnMemoria();
      await montarApp(tester, almacen: almacen);
      await iniciarSesion(tester, recordar: true);
      expect(almacen.valor, isNotNull);

      // Simula cerrar y volver a abrir la app con el mismo almacén
      await tester.pumpWidget(const SizedBox());
      await montarApp(tester, almacen: almacen);
      expect(find.text('Hola, Rosa'), findsOneWidget);
    });

    testWidgets('contraseña incorrecta muestra el mensaje de la API', (
      tester,
    ) async {
      await montarApp(tester);
      await iniciarSesion(tester, password: 'incorrecta');
      expect(find.text('DNI o contraseña incorrectos'), findsOneWidget);
      expect(find.text('Bienvenido de nuevo'), findsOneWidget);
    });

    testWidgets('un coordinador no puede entrar a la app móvil', (
      tester,
    ) async {
      final servicios = await montarApp(
        tester,
        cliente: apiFalsa(rol: 'COORDINADOR'),
      );
      await iniciarSesion(tester, dni: '70000001');
      expect(
        find.textContaining('solo para el personal de serenazgo'),
        findsOneWidget,
      );
      expect(servicios.sesion.activa, isFalse);
    });
  });

  group('Protección de pantallas en el móvil (ST-3.2)', () {
    testWidgets('si la API responde 401, vuelve al login con aviso', (
      tester,
    ) async {
      final servicios = await montarApp(
        tester,
        cliente: apiFalsa(perfilValido: false),
      );
      await iniciarSesion(tester);

      expect(servicios.sesion.activa, isFalse);
      expect(find.text('Bienvenido de nuevo'), findsOneWidget);
      expect(
        find.text('Tu sesión expiró. Vuelve a iniciar sesión.'),
        findsOneWidget,
      );
    });

    testWidgets('al cerrar sesión vuelve al login y borra el token', (
      tester,
    ) async {
      final almacen = AlmacenEnMemoria();
      await montarApp(tester, almacen: almacen);
      await iniciarSesion(tester, recordar: true);

      await tester.tap(find.byKey(const Key('boton-cerrar-sesion')));
      await tester.pumpAndSettle();
      await tester.tap(find.widgetWithText(FilledButton, 'Cerrar sesión'));
      await tester.pumpAndSettle();

      expect(find.text('Bienvenido de nuevo'), findsOneWidget);
      expect(find.text('Hola, Rosa'), findsNothing);
      expect(almacen.valor, isNull);
    });

    testWidgets('un token guardado ya vencido no abre la sesión', (
      tester,
    ) async {
      final almacen = AlmacenEnMemoria()
        ..valor = jsonEncode({
          'token': tokenFalso(vence: const Duration(minutes: -1)),
          'usuario': {'nombres': 'Rosa', 'rol': 'PARTICIPANTE'},
        });
      await montarApp(tester, almacen: almacen);

      expect(find.text('Bienvenido de nuevo'), findsOneWidget);
      expect(almacen.valor, isNull);
    });
  });

  group('tokenVencido', () {
    test('detecta tokens vigentes, vencidos y mal formados', () {
      expect(tokenVencido(tokenFalso(vence: const Duration(hours: 1))), isFalse);
      expect(
        tokenVencido(tokenFalso(vence: const Duration(seconds: -5))),
        isTrue,
      );
      expect(tokenVencido('no-es-un-token'), isTrue);
    });
  });
}

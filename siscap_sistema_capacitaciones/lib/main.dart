import 'package:material_ui/material_ui.dart';

import 'app.dart';
import 'servicios.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final servicios = Servicios.crear();
  // Si hay un token vigente guardado, se entra directo al inicio
  await servicios.sesion.cargar();
  runApp(SiscapApp(servicios: servicios));
}

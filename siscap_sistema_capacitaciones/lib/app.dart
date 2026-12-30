import 'package:material_ui/material_ui.dart';

import 'pantallas/inicio_pantalla.dart';
import 'pantallas/login_pantalla.dart';
import 'servicios.dart';
import 'tema/tema.dart';

class SiscapApp extends StatefulWidget {
  const SiscapApp({super.key, required this.servicios});

  final Servicios servicios;

  @override
  State<SiscapApp> createState() => _SiscapAppState();
}

class _SiscapAppState extends State<SiscapApp> with WidgetsBindingObserver {
  final _navigatorKey = GlobalKey<NavigatorState>();
  late bool _habiaSesion;

  @override
  void initState() {
    super.initState();
    _habiaSesion = widget.servicios.sesion.activa;
    widget.servicios.sesion.addListener(_alCambiarSesion);
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    widget.servicios.sesion.removeListener(_alCambiarSesion);
    super.dispose();
  }

  /// Al cerrar sesión se descartan todas las pantallas privadas abiertas:
  /// el botón Atrás ya no puede volver a ellas.
  void _alCambiarSesion() {
    final hay = widget.servicios.sesion.activa;
    if (_habiaSesion && !hay) {
      _navigatorKey.currentState?.popUntil((ruta) => ruta.isFirst);
    }
    _habiaSesion = hay;
  }

  /// Al volver a la app, revisa si el token venció mientras estaba en segundo plano.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      widget.servicios.sesion.verificarVencimiento();
    }
  }

  @override
  Widget build(BuildContext context) {
    final sesion = widget.servicios.sesion;
    return MaterialApp(
      navigatorKey: _navigatorKey,
      title: 'SISCAP',
      debugShowCheckedModeBanner: false,
      theme: temaSiscap(),
      // La pantalla base depende de la sesión: sin sesión no hay forma
      // de llegar a las pantallas privadas.
      home: ListenableBuilder(
        listenable: sesion,
        builder: (context, _) => sesion.activa
            ? InicioPantalla(servicios: widget.servicios)
            : LoginPantalla(servicios: widget.servicios),
      ),
    );
  }
}

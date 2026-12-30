import 'package:material_ui/material_ui.dart';

import '../api/api_cliente.dart';
import '../servicios.dart';
import '../tema/tema.dart';

/// Pantalla de inicio del serenazgo. Las secciones se completan en las
/// siguientes historias (agenda HU-05, asistencia HU-06, certificados).
class InicioPantalla extends StatefulWidget {
  const InicioPantalla({super.key, required this.servicios});

  final Servicios servicios;

  @override
  State<InicioPantalla> createState() => _InicioPantallaState();
}

class _InicioPantallaState extends State<InicioPantalla> {
  String? _dniVerificado;
  String? _error;

  @override
  void initState() {
    super.initState();
    _verificarSesion();
  }

  /// Petición protegida: si el token venció o la cuenta fue desactivada,
  /// el cliente cierra la sesión y la app vuelve al login.
  Future<void> _verificarSesion() async {
    try {
      final perfil =
          await widget.servicios.api.get('/auth/perfil')
              as Map<String, dynamic>;
      if (mounted) {
        setState(() {
          _dniVerificado = perfil['dni'] as String?;
          _error = null;
        });
      }
    } on ApiExcepcion catch (e) {
      if (mounted) setState(() => _error = e.mensaje);
    }
  }

  Future<void> _confirmarCierre() async {
    final salir = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Cerrar sesión'),
        content: const Text('¿Seguro que quieres salir de SISCAP?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancelar'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Cerrar sesión'),
          ),
        ],
      ),
    );
    if (salir ?? false) {
      await widget.servicios.auth.cerrarSesion();
    }
  }

  @override
  Widget build(BuildContext context) {
    final usuario = widget.servicios.sesion.usuario;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: ColoresSiscap.azulMarino,
        foregroundColor: Colors.white,
        title: const Text(
          'SISCAP',
          style: TextStyle(fontWeight: FontWeight.w800),
        ),
        actions: [
          IconButton(
            key: const Key('boton-cerrar-sesion'),
            tooltip: 'Cerrar sesión',
            icon: const Icon(Icons.logout),
            onPressed: _confirmarCierre,
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _verificarSesion,
        child: ListView(
          padding: const EdgeInsets.all(24),
          children: [
            Text(
              'Hola, ${usuario?.nombres ?? ''}',
              style: const TextStyle(
                fontSize: 26,
                fontWeight: FontWeight.w700,
                color: ColoresSiscap.texto,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              _dniVerificado != null
                  ? 'Sesión verificada · DNI $_dniVerificado'
                  : (_error ?? 'Verificando sesión…'),
              style: TextStyle(
                fontSize: 13,
                color: _error != null
                    ? ColoresSiscap.error
                    : ColoresSiscap.textoSuave,
              ),
            ),
            const SizedBox(height: 28),
            const _Seccion(
              icono: Icons.calendar_month_outlined,
              titulo: 'Mi agenda',
              detalle: 'Capacitaciones a las que estás convocado',
            ),
            const _Seccion(
              icono: Icons.qr_code_scanner,
              titulo: 'Registrar asistencia',
              detalle: 'Escanea el código QR de la sesión',
            ),
            const _Seccion(
              icono: Icons.workspace_premium_outlined,
              titulo: 'Mis certificados',
              detalle: 'Descarga tus certificados',
            ),
          ],
        ),
      ),
    );
  }
}

class _Seccion extends StatelessWidget {
  const _Seccion({
    required this.icono,
    required this.titulo,
    required this.detalle,
  });

  final IconData icono;
  final String titulo;
  final String detalle;

  @override
  Widget build(BuildContext context) => Card(
    elevation: 0,
    color: Colors.white,
    margin: const EdgeInsets.only(bottom: 12),
    shape: RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(12),
      side: const BorderSide(color: ColoresSiscap.borde),
    ),
    child: ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      leading: Icon(icono, color: ColoresSiscap.azul),
      title: Text(titulo, style: const TextStyle(fontWeight: FontWeight.w600)),
      subtitle: Text(detalle),
      trailing: const Text(
        'Próximamente',
        style: TextStyle(fontSize: 11, color: ColoresSiscap.textoSuave),
      ),
    ),
  );
}

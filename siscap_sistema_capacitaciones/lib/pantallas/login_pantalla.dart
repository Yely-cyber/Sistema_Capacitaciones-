import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';

import '../api/api_cliente.dart';
import '../servicios.dart';
import '../tema/tema.dart';

/// ST-1.5: Login móvil según el prototipo de Figma.
class LoginPantalla extends StatefulWidget {
  const LoginPantalla({super.key, required this.servicios});

  final Servicios servicios;

  @override
  State<LoginPantalla> createState() => _LoginPantallaState();
}

class _LoginPantallaState extends State<LoginPantalla> {
  final _formKey = GlobalKey<FormState>();
  final _dniCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  bool _verPassword = false;
  bool _recordar = false;
  bool _enviando = false;
  String? _error;
  String? _ayuda;

  @override
  void dispose() {
    _dniCtrl.dispose();
    _passwordCtrl.dispose();
    super.dispose();
  }

  String? _validarDni(String? valor) {
    final dni = valor ?? '';
    if (dni.isEmpty) return 'Ingresa tu número de DNI';
    if (!RegExp(r'^\d{8}$').hasMatch(dni)) return 'El DNI debe tener 8 dígitos';
    return null;
  }

  String? _validarPassword(String? valor) =>
            (valor == null || valor.isEmpty) ? 'La contraseña es obligatoria' : null;

  Future<void> _enviar() async {
    FocusScope.of(context).unfocus();
    setState(() {
      _error = null;
      _ayuda = null;
    });
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() => _enviando = true);
    try {
      // Si todo sale bien, la app cambia sola a la pantalla de inicio
      await widget.servicios.auth.iniciarSesion(
        dni: _dniCtrl.text,
        password: _passwordCtrl.text,
        recordar: _recordar,
      );
    } on ApiExcepcion catch (e) {
      if (mounted) setState(() => _error = e.mensaje);
    } finally {
      if (mounted) setState(() => _enviando = false);
    }
  }

  void _mostrarAyuda(String mensaje) => setState(() {
    _error = null;
    _ayuda = mensaje;
  });

  @override
  Widget build(BuildContext context) {
    final sesionExpirada = widget.servicios.sesion.sesionExpirada;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        body: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const _Cabecera(),
              Padding(
                padding: const EdgeInsets.fromLTRB(24, 32, 24, 24),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Bienvenido de nuevo',
                        style: TextStyle(
                          fontSize: 26,
                          fontWeight: FontWeight.w700,
                          color: ColoresSiscap.texto,
                        ),
                      ),
                      const SizedBox(height: 8),
                      const Text(
                        'Ingresa tus datos y continúa tu capacitación.',
                        style: TextStyle(
                          fontSize: 14,
                          color: ColoresSiscap.textoSuave,
                        ),
                      ),
                      const SizedBox(height: 24),
                      if (sesionExpirada && _error == null)
                        const _Alerta(
                          mensaje: ApiCliente.mensajeSesionExpirada,
                          tipo: _TipoAlerta.aviso,
                        ),
                      const _Etiqueta('Número de DNI'),
                      TextFormField(
                        key: const Key('campo-dni'),
                        controller: _dniCtrl,
                        keyboardType: TextInputType.number,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.username],
                        inputFormatters: [
                          FilteringTextInputFormatter.digitsOnly,
                          LengthLimitingTextInputFormatter(8),
                        ],
                        validator: _validarDni,
                        decoration: const InputDecoration(
                          hintText: 'Ingresa tus 8 dígitos',
                          prefixIcon: Icon(Icons.badge_outlined),
                        ),
                      ),
                      const SizedBox(height: 20),
                      const _Etiqueta('Contraseña'),
                      TextFormField(
                        key: const Key('campo-password'),
                        controller: _passwordCtrl,
                        obscureText: !_verPassword,
                        textInputAction: TextInputAction.done,
                        autofillHints: const [AutofillHints.password],
                        onFieldSubmitted: (_) => _enviar(),
                        validator: _validarPassword,
                        decoration: InputDecoration(
                          hintText: 'Ingresa tu contraseña',
                          prefixIcon: const Icon(Icons.lock_outline),
                          suffixIcon: IconButton(
                            tooltip: _verPassword
                                ? 'Ocultar contraseña'
                                : 'Mostrar contraseña',
                            icon: Icon(
                              _verPassword
                                  ? Icons.visibility_off_outlined
                                  : Icons.visibility_outlined,
                            ),
                            onPressed: () =>
                                setState(() => _verPassword = !_verPassword),
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          InkWell(
                            borderRadius: BorderRadius.circular(6),
                            onTap: () => setState(() => _recordar = !_recordar),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Checkbox(
                                  key: const Key('check-recordarme'),
                                  value: _recordar,
                                  activeColor: ColoresSiscap.azul,
                                  visualDensity: VisualDensity.compact,
                                  onChanged: (v) =>
                                      setState(() => _recordar = v ?? false),
                                ),
                                const Text(
                                  'Recordarme',
                                  style: TextStyle(
                                    fontSize: 13,
                                    color: ColoresSiscap.textoSuave,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const Spacer(),
                          _Enlace(
                            '¿Olvidaste tu contraseña?',
                            onTap: () => _mostrarAyuda(
                              'Para restablecer tu contraseña, comunícate con el '
                              'coordinador de capacitaciones.',
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 16),
                      if (_error != null)
                        _Alerta(mensaje: _error!, tipo: _TipoAlerta.error),
                      if (_ayuda != null)
                        _Alerta(mensaje: _ayuda!, tipo: _TipoAlerta.info),
                      SizedBox(
                        height: 56,
                        child: FilledButton(
                          key: const Key('boton-ingresar'),
                          onPressed: _enviando ? null : _enviar,
                          style: FilledButton.styleFrom(
                            backgroundColor: ColoresSiscap.lima,
                            foregroundColor: ColoresSiscap.azulMarino,
                            disabledBackgroundColor: ColoresSiscap.lima
                                .withValues(alpha: 0.6),
                            disabledForegroundColor: ColoresSiscap.azulMarino,
                            shape: RoundedRectangleBorder(
                              borderRadius: BorderRadius.circular(10),
                            ),
                            textStyle: const TextStyle(
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          child: _enviando
                              ? const SizedBox(
                                  width: 22,
                                  height: 22,
                                  child: CircularProgressIndicator(
                                    strokeWidth: 2.5,
                                    color: ColoresSiscap.azulMarino,
                                  ),
                                )
                              : const Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Text('Iniciar sesión'),
                                    SizedBox(width: 12),
                                    Icon(Icons.arrow_forward, size: 20),
                                  ],
                                ),
                        ),
                      ),
                      const SizedBox(height: 24),
                      const Text(
                        '¿Es tu primer ingreso?',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: 13,
                          color: ColoresSiscap.textoSuave,
                        ),
                      ),
                      const SizedBox(height: 6),
                      Center(
                        child: _Enlace(
                          'Contacta a tu coordinador',
                          onTap: () => _mostrarAyuda(
                            'Tu cuenta la crea el coordinador de capacitaciones. '
                            'Solicítale tu usuario y contraseña.',
                          ),
                        ),
                      ),
                      const SizedBox(height: 36),
                      const _Pie(),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Cabecera extends StatelessWidget {
  const _Cabecera();

  @override
  Widget build(BuildContext context) {
    final arriba = MediaQuery.paddingOf(context).top;
    return Container(
      color: ColoresSiscap.azulMarino,
      padding: EdgeInsets.fromLTRB(24, arriba + 28, 24, 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                width: 52,
                height: 52,
                decoration: BoxDecoration(
                  color: ColoresSiscap.lima,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(
                  Icons.verified_user_outlined,
                  color: ColoresSiscap.azulMarino,
                  size: 30,
                ),
              ),
              const SizedBox(width: 14),
              const Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'SISCAP',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 24,
                      fontWeight: FontWeight.w800,
                      height: 1.1,
                    ),
                  ),
                  SizedBox(height: 2),
                  Text(
                    'PLATAFORMA DE CAPACITACIÓN',
                    style: TextStyle(
                      color: Color(0xFFB9C3D9),
                      fontSize: 10,
                      letterSpacing: 1.4,
                    ),
                  ),
                ],
              ),
            ],
          ),
          const SizedBox(height: 28),
          const Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Padding(
                padding: EdgeInsets.only(top: 4, right: 10),
                child: CircleAvatar(radius: 3, backgroundColor: ColoresSiscap.lima),
              ),
              Expanded(
                child: Text(
                  'SEGURIDAD CIUDADANA - DISTRITO DE OROPESA, QUISPICANCHIS',
                  style: TextStyle(
                    color: ColoresSiscap.lima,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.8,
                    height: 1.4,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          const Text.rich(
            TextSpan(
              style: TextStyle(
                color: Colors.white,
                fontSize: 30,
                fontWeight: FontWeight.w700,
                height: 1.2,
                letterSpacing: -0.5,
              ),
              children: [
                TextSpan(text: 'Más preparación.\nMás seguridad.\n'),
                TextSpan(
                  text: 'Mejor ciudad.',
                  style: TextStyle(color: ColoresSiscap.lima),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _Etiqueta extends StatelessWidget {
  const _Etiqueta(this.texto);

  final String texto;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.only(bottom: 8),
    child: Text(
      texto,
      style: const TextStyle(
        fontSize: 14,
        fontWeight: FontWeight.w600,
        color: ColoresSiscap.texto,
      ),
    ),
  );
}

class _Enlace extends StatelessWidget {
  const _Enlace(this.texto, {required this.onTap});

  final String texto;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => InkWell(
    onTap: onTap,
    borderRadius: BorderRadius.circular(4),
    child: Padding(
      padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 2),
      child: Text(
        texto,
        style: const TextStyle(
          fontSize: 13,
          fontWeight: FontWeight.w600,
          color: ColoresSiscap.azul,
        ),
      ),
    ),
  );
}

enum _TipoAlerta { error, aviso, info }

class _Alerta extends StatelessWidget {
  const _Alerta({required this.mensaje, required this.tipo});

  final String mensaje;
  final _TipoAlerta tipo;

  @override
  Widget build(BuildContext context) {
    final (fondo, texto) = switch (tipo) {
      _TipoAlerta.error => (const Color(0xFFFDECEC), const Color(0xFF9B1C1C)),
      _TipoAlerta.aviso => (const Color(0xFFFFF6DC), const Color(0xFF7A5300)),
      _TipoAlerta.info => (ColoresSiscap.azulSuave, const Color(0xFF1E3A8A)),
    };
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: fondo,
        borderRadius: BorderRadius.circular(10),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.info_outline, size: 18, color: texto),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              mensaje,
              style: TextStyle(fontSize: 13, color: texto, height: 1.35),
            ),
          ),
        ],
      ),
    );
  }
}

class _Pie extends StatelessWidget {
  const _Pie();

  @override
  Widget build(BuildContext context) {
    const estilo = TextStyle(fontSize: 11.5, color: ColoresSiscap.textoSuave);
    return const Column(
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.lock_outline, size: 13, color: ColoresSiscap.textoSuave),
            SizedBox(width: 6),
            Text('Acceso exclusivo para personal de serenazgo', style: estilo),
          ],
        ),
        SizedBox(height: 12),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text('Política de privacidad', style: estilo),
            SizedBox(width: 28),
            Text('Términos de uso', style: estilo),
          ],
        ),
      ],
    );
  }
}

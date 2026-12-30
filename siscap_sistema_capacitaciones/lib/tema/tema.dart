import 'package:material_ui/material_ui.dart';

/// Colores del prototipo de Figma.
abstract final class ColoresSiscap {
  static const azulMarino = Color(0xFF091E49);
  static const lima = Color(0xFFB3FF38);
  static const azul = Color(0xFF244CDF);
  static const azulSuave = Color(0xFFEEF3FF);
  static const fondo = Color(0xFFF7FAFF);
  static const texto = Color(0xFF0F1B3D);
  static const textoSuave = Color(0xFF6B7280);
  static const borde = Color(0xFFE2E6EF);
  static const error = Color(0xFFC62828);
}

ThemeData temaSiscap() {
  final bordeCampo = OutlineInputBorder(
    borderRadius: BorderRadius.circular(10),
    borderSide: const BorderSide(color: ColoresSiscap.borde, width: 1.5),
  );
  return ThemeData(
    colorScheme: ColorScheme.fromSeed(
      seedColor: ColoresSiscap.azul,
      primary: ColoresSiscap.azul,
      surface: ColoresSiscap.fondo,
    ),
    scaffoldBackgroundColor: ColoresSiscap.fondo,
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Colors.white,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 18),
      hintStyle: const TextStyle(color: Color(0xFF8A92A6)),
      prefixIconColor: const Color(0xFF5B6478),
      suffixIconColor: const Color(0xFF5B6478),
      border: bordeCampo,
      enabledBorder: bordeCampo,
      focusedBorder: bordeCampo.copyWith(
        borderSide: const BorderSide(color: ColoresSiscap.azul, width: 1.5),
      ),
      errorBorder: bordeCampo.copyWith(
        borderSide: const BorderSide(color: ColoresSiscap.error, width: 1.5),
      ),
      focusedErrorBorder: bordeCampo.copyWith(
        borderSide: const BorderSide(color: ColoresSiscap.error, width: 1.5),
      ),
    ),
  );
}

/// Datos del usuario que devuelve POST /auth/login.
class UsuarioSesion {
  const UsuarioSesion({required this.nombres, required this.rol});

  factory UsuarioSesion.fromJson(Map<String, dynamic> json) => UsuarioSesion(
    nombres: json['nombres'] as String,
    rol: json['rol'] as String,
  );

  final String nombres;

  /// COORDINADOR, INSTRUCTOR o PARTICIPANTE (serenazgo).
  final String rol;

  bool get esParticipante => rol == 'PARTICIPANTE';

  Map<String, dynamic> toJson() => {'nombres': nombres, 'rol': rol};
}

/// URL de la API de SISCAP.
///
/// En el emulador de Android, 10.0.2.2 apunta al localhost de la PC.
/// En un celular real, usa la IP de la PC en la misma red Wi-Fi:
///   flutter run --dart-define=API_URL=http://192.168.1.50:3000
const String apiUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://10.0.2.2:3000',
);

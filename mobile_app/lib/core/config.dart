// Settings that are fixed when the app is built
abstract final class AppConfig {
  // Change with: flutter run --dart-define=API_URL=https://example.com
  static const apiUrl = String.fromEnvironment(
    'API_URL',
    // Reaches the computer over USB after "adb reverse tcp:4000 tcp:4000"
    defaultValue: 'http://localhost:4000',
  );

  // The website, where shared links open
  static const webUrl = String.fromEnvironment(
    'WEB_URL',
    defaultValue: 'http://localhost:5173',
  );

  static String shareLink(String token) => '$webUrl/s/$token';
}

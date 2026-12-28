import 'package:cookie_jar/cookie_jar.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';

// Saves cookies as files, so the login stays after the app is closed
CookieJar savedCookieJar(String folder) {
  return PersistCookieJar(storage: FileStorage('$folder/cookies/'));
}

// The folder is private to this app
Future<CookieJar> openCookieJar() async {
  final folder = await getApplicationSupportDirectory();
  return savedCookieJar(folder.path);
}

// Kept in memory unless main() gives the saved one
final cookieJarProvider = Provider<CookieJar>((ref) => CookieJar());

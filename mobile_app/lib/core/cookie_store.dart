import 'package:cookie_jar/cookie_jar.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

// Saves cookies as files, so the login stays after the app is closed
CookieJar savedCookieJar(String folder) {
  return PersistCookieJar(storage: FileStorage('$folder/cookies/'));
}

// Kept in memory unless main() gives the saved one
final cookieJarProvider = Provider<CookieJar>((ref) => CookieJar());

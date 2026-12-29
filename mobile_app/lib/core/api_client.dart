import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'config.dart';
import 'cookie_store.dart';
import 'session.dart';

// Every request to the server goes through this
Dio createApiClient(CookieJar cookieJar) {
  final client = Dio(
    BaseOptions(
      baseUrl: '${AppConfig.apiUrl}/api',
      connectTimeout: const Duration(seconds: 10),
      // The longest wait between two pieces of data, so big files still work
      sendTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
      // Names the app in the list of logged-in devices
      headers: {'user-agent': 'CloudShare/1.0 (Android)'},
    ),
  );
  client.interceptors.add(CookieManager(cookieJar));
  return client;
}

final apiClientProvider = Provider<Dio>((ref) {
  final client = createApiClient(ref.watch(cookieJarProvider));
  client.interceptors.add(
    InterceptorsWrapper(
      onError: (error, handler) {
        // At these two, 401 doesn't mean that a login has just ended
        const expected = {'/auth/login', '/auth/me'};
        if (error.response?.statusCode == 401 &&
            !expected.contains(error.requestOptions.path)) {
          ref.read(sessionEndedProvider.notifier).report();
        }
        handler.next(error);
      },
    ),
  );
  ref.onDispose(client.close);
  return client;
});

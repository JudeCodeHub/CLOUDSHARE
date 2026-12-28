import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:dio_cookie_manager/dio_cookie_manager.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'config.dart';
import 'cookie_store.dart';

// Every request to the server goes through this
Dio createApiClient(CookieJar cookieJar) {
  final client = Dio(
    BaseOptions(
      baseUrl: '${AppConfig.apiUrl}/api',
      connectTimeout: const Duration(seconds: 10),
      // The longest wait between two pieces of data, so big files still work
      sendTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
    ),
  );
  client.interceptors.add(CookieManager(cookieJar));
  return client;
}

final apiClientProvider = Provider<Dio>((ref) {
  final client = createApiClient(ref.watch(cookieJarProvider));
  ref.onDispose(client.close);
  return client;
});

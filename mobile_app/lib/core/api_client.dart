import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'config.dart';

// Every request to the server goes through this
Dio createApiClient() {
  return Dio(
    BaseOptions(
      baseUrl: '${AppConfig.apiUrl}/api',
      connectTimeout: const Duration(seconds: 10),
      // The longest wait between two pieces of data, so big files still work
      sendTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
    ),
  );
}

final apiClientProvider = Provider<Dio>((ref) {
  final client = createApiClient();
  ref.onDispose(client.close);
  return client;
});

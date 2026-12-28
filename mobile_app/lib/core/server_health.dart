import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'api_client.dart';

// True when the server and its database answer
Future<bool> checkServer(Dio api) async {
  try {
    await api.get<void>('/health');
    return true;
  } on DioException {
    return false;
  }
}

final serverHealthProvider = FutureProvider.autoDispose<bool>(
  (ref) => checkServer(ref.watch(apiClientProvider)),
);

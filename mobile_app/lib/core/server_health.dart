import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'api_client.dart';
import 'api_error.dart';

// Null when the server and its database answer
Future<ApiError?> checkServer(Dio api) async {
  try {
    await api.get<void>('/health');
    return null;
  } on DioException catch (error) {
    return ApiError.from(error);
  }
}

final serverHealthProvider = FutureProvider.autoDispose<ApiError?>(
  (ref) => checkServer(ref.watch(apiClientProvider)),
);

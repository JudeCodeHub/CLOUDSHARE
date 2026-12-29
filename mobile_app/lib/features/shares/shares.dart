import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';
import 'share.dart';

Future<List<Share>> fetchShares(Dio api) async {
  try {
    final response = await api.get<Map<String, dynamic>>('/shares');
    return [
      for (final share in response.data!['shares'] as List)
        Share.fromJson(share as Map<String, dynamic>),
    ];
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}

final sharesProvider = FutureProvider.autoDispose<List<Share>>((ref) {
  ref.watch(currentUserProvider.select((user) => user.value?.id));
  return fetchShares(ref.watch(apiClientProvider));
}, retry: (_, _) => null);

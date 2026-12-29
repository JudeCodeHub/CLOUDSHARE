import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';

// What the plan allows and how much is used; a null limit means none to show
typedef PlanUsage = ({
  int aiRequestsToday,
  int? aiRequestLimit,
  int openFileRequests,
  int? fileRequestLimit,
  int fileSizeMb,
});

final planUsageProvider = FutureProvider.autoDispose<PlanUsage>((ref) async {
  ref.watch(currentUserProvider.select((user) => user.value?.id));
  try {
    final response = await ref
        .watch(apiClientProvider)
        .get<Map<String, dynamic>>('/auth/usage');
    final data = response.data!;
    final limits = data['limits'] as Map<String, dynamic>;
    return (
      aiRequestsToday: data['ai_requests_today'] as int,
      aiRequestLimit: limits['ai_requests'] as int?,
      openFileRequests: data['open_file_requests'] as int,
      fileRequestLimit: limits['file_requests'] as int?,
      fileSizeMb: (limits['file_size_mb'] as num).toInt(),
    );
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}, retry: (_, _) => null);

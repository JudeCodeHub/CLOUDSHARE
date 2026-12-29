import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import '../auth/current_user.dart';

// A place where the account is logged in
typedef Device = ({
  String id,
  String name,
  bool isMobile,
  bool isCurrent,
  DateTime loggedInAt,
});

// This device comes first, as the server sends it
final devicesProvider = FutureProvider.autoDispose<List<Device>>((ref) async {
  ref.watch(currentUserProvider.select((user) => user.value?.id));
  try {
    final response = await ref
        .watch(apiClientProvider)
        .get<Map<String, dynamic>>('/auth/sessions');
    return [
      for (final session in response.data!['sessions'] as List)
        (
          id: '${(session as Map<String, dynamic>)['id']}',
          name: session['device'] as String? ?? 'Unknown device',
          isMobile: session['is_mobile'] as bool,
          isCurrent: session['is_current'] as bool,
          loggedInAt: DateTime.parse(session['created_at'] as String),
        ),
    ];
  } on DioException catch (error) {
    throw ApiError.from(error);
  }
}, retry: (_, _) => null);

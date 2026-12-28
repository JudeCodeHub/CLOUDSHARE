import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import 'user.dart';

// Null when nobody is logged in
Future<User?> fetchCurrentUser(Dio api) async {
  try {
    final response = await api.get<Map<String, dynamic>>('/auth/me');
    return User.fromJson(response.data!['user'] as Map<String, dynamic>);
  } on DioException catch (error) {
    final problem = ApiError.from(error);
    if (problem.isLoggedOut) return null;
    throw problem;
  }
}

final currentUserProvider = FutureProvider<User?>(
  (ref) => fetchCurrentUser(ref.watch(apiClientProvider)),
  // Show the problem at once instead of trying again in the background
  retry: (_, _) => null,
);

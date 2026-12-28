import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';
import 'current_user.dart';

// Logs in or signs up; returns what went wrong, or null
Future<ApiError?> submitAuth(
  WidgetRef ref,
  String path,
  Map<String, String> data, {
  void Function(Map<String, dynamic> reply)? onReply,
}) async {
  try {
    final response = await ref
        .read(apiClientProvider)
        .post<Map<String, dynamic>>(path, data: data);
    onReply?.call(response.data ?? const {});
    if (!ref.context.mounted) return null;
    // Lets the phone offer to save the password
    TextInput.finishAutofillContext();
    // The router opens the drive once the user has loaded
    ref.invalidate(currentUserProvider);
    await ref.read(currentUserProvider.future);
    return null;
  } on DioException catch (error) {
    return ApiError.from(error);
  } on ApiError catch (error) {
    return error;
  }
}

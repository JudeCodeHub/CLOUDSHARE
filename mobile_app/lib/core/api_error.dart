import 'package:dio/dio.dart';

// A failed request, with a message that can be shown to the user
class ApiError implements Exception {
  const ApiError(this.message, {this.status, this.isOffline = false});

  factory ApiError.from(DioException error) {
    final response = error.response;
    if (response == null) {
      return switch (error.type) {
        DioExceptionType.connectionTimeout ||
        DioExceptionType.sendTimeout ||
        DioExceptionType.receiveTimeout => const ApiError(
          'The server took too long to answer. Try again.',
          isOffline: true,
        ),
        DioExceptionType.cancel => const ApiError('Cancelled'),
        _ => const ApiError(
          "Can't reach the server. Check your internet.",
          isOffline: true,
        ),
      };
    }
    // The server sends {"error": "..."} with a message that is safe to show
    final body = response.data;
    final message = body is Map ? body['error'] : null;
    return ApiError(
      message is String && message.isNotEmpty
          ? message
          : 'Something went wrong',
      status: response.statusCode,
    );
  }

  final String message;
  final int? status;
  final bool isOffline;

  // The login has ended
  bool get isLoggedOut => status == 401;

  @override
  String toString() => message;
}

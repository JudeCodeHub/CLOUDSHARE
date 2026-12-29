import 'dart:typed_data';

import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/core/api_error.dart';
import 'package:cloudshare/core/session.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

// Answers every request with one status, without a network
class _FakeServer implements HttpClientAdapter {
  _FakeServer(this.status, [this.body = '']);

  final int status;
  final String body;
  Uri? lastUrl;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    lastUrl = options.uri;
    return ResponseBody.fromString(
      body,
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

// Gives a cookie to whoever asks, and remembers the last request
class _CookieServer implements HttpClientAdapter {
  RequestOptions? lastRequest;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    lastRequest = options;
    return ResponseBody.fromString(
      '{}',
      200,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
        'set-cookie': ['session=abc; Path=/'],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  Future<(ApiError?, Uri?)> check(int status, [String body = '{}']) async {
    final server = _FakeServer(status, body);
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    try {
      await api.get<void>('/health');
      return (null, server.lastUrl);
    } on DioException catch (error) {
      return (ApiError.from(error), server.lastUrl);
    }
  }

  test('sends requests under /api', () async {
    final (problem, url) = await check(200);

    expect(problem, isNull);
    expect(url?.path, '/api/health');
  });

  test("shows the server's own message", () async {
    final (problem, _) = await check(401, '{"error": "Please log in"}');

    expect(problem?.message, 'Please log in');
    expect(problem?.isLoggedOut, isTrue);
  });

  test('uses a general message when the server sends none', () async {
    final (problem, _) = await check(502, '"Bad gateway"');

    expect(problem?.message, 'Something went wrong');
    expect(problem?.status, 502);
  });

  test('says when the server cannot be reached', () {
    final request = RequestOptions(path: '/health');
    ApiError from(DioExceptionType type) =>
        ApiError.from(DioException(requestOptions: request, type: type));

    expect(from(DioExceptionType.connectionError).isOffline, isTrue);
    expect(from(DioExceptionType.receiveTimeout).message, contains('too long'));
  });

  test('keeps the login cookie and names the app', () async {
    final server = _CookieServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await api.post<void>('/auth/login');
    await api.get<void>('/auth/me');

    expect(server.lastRequest?.headers['cookie'], 'session=abc');
    expect(server.lastRequest?.headers['user-agent'], contains('CloudShare/'));
  });

  test('reports an ended login, but not a wrong password', () async {
    final container = ProviderContainer();
    addTearDown(container.dispose);
    final api = container.read(apiClientProvider)
      ..httpClientAdapter = _FakeServer(401, '{}');
    Future<void> call(String path) =>
        api.get<void>(path).then((_) {}, onError: (_) {});

    await call('/auth/login');
    await call('/auth/me');
    expect(container.read(sessionEndedProvider), 0);
    await call('/files');
    expect(container.read(sessionEndedProvider), 1);
  });

  test('tells a cancelled request from a lost connection', () {
    final problem = ApiError.from(
      DioException(
        requestOptions: RequestOptions(path: '/health'),
        type: DioExceptionType.cancel,
      ),
    );

    expect(problem.isOffline, isFalse);
    expect(problem.message, 'Cancelled');
  });
}

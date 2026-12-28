import 'dart:typed_data';

import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/core/server_health.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

// Answers every request with one status, without a network
class _FakeServer implements HttpClientAdapter {
  _FakeServer(this.status);

  final int status;
  Uri? lastUrl;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    lastUrl = options.uri;
    return ResponseBody.fromString('', status);
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  Future<(bool, Uri?)> check(int status) async {
    final server = _FakeServer(status);
    final api = createApiClient()..httpClientAdapter = server;
    return (await checkServer(api), server.lastUrl);
  }

  test('asks the health address under /api', () async {
    final (isUp, url) = await check(200);

    expect(isUp, isTrue);
    expect(url?.path, '/api/health');
  });

  test('a server error means not reachable', () async {
    final (isUp, _) = await check(500);

    expect(isUp, isFalse);
  });
}

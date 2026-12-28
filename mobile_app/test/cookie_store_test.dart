import 'dart:io';
import 'dart:typed_data';

import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/core/cookie_store.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

// Gives a login cookie and remembers what the app sends back
class _FakeServer implements HttpClientAdapter {
  String? sentCookie;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    sentCookie = options.headers['cookie'] as String?;
    return ResponseBody.fromString(
      '',
      200,
      headers: {
        if (options.path == '/auth/login')
          'set-cookie': [
            'cloudshare_session=abc; Max-Age=3600; Path=/; HttpOnly',
          ],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  test('sends the login cookie again after the app restarts', () async {
    final folder = await Directory.systemTemp.createTemp('cookies');
    addTearDown(() => folder.delete(recursive: true));
    final server = _FakeServer();
    Dio startApp() =>
        createApiClient(savedCookieJar(folder.path))
          ..httpClientAdapter = server;

    await startApp().post<void>('/auth/login');
    await startApp().get<void>('/auth/me');

    expect(server.sentCookie, 'cloudshare_session=abc');
  });
}

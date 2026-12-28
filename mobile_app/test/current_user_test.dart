import 'dart:convert';
import 'dart:typed_data';

import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/core/api_error.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

class _FakeServer implements HttpClientAdapter {
  _FakeServer(this.status, this.body);

  final int status;
  final Object body;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    return ResponseBody.fromString(
      jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

Future<User?> _fetch(int status, Object body) {
  final api = createApiClient(CookieJar())
    ..httpClientAdapter = _FakeServer(status, body);
  return fetchCurrentUser(api);
}

void main() {
  test('reads the logged in user', () async {
    final user = await _fetch(200, {
      'user': {
        'id': 'a1b2',
        'name': 'Sam',
        'email': 'sam@example.com',
        'plan': 'free',
        'storage_used': 2048,
        'storage_limit': 1073741824,
        'has_password': true,
        'avatar_url': null,
      },
    });

    expect(user?.name, 'Sam');
    expect(user?.storageUsed, 2048);
    expect(user?.avatarUrl, isNull);
  });

  test('is nobody when the login has ended', () async {
    expect(await _fetch(401, {'error': 'Please log in'}), isNull);
  });

  test('passes other problems on', () async {
    await expectLater(
      _fetch(500, {'error': 'Something went wrong'}),
      throwsA(isA<ApiError>()),
    );
  });
}

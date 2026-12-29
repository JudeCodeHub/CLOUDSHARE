import 'dart:convert';

import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/drive/thumbnails.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

// Deletes the account only with the right password
class _FakeServer implements HttpClientAdapter {
  bool isDeleted = false;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    ResponseBody json(int status, Object body) => ResponseBody.fromString(
      jsonEncode(body),
      status,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );

    if (options.path == '/auth/delete-account') {
      if ((options.data as Map)['password'] != 'right') {
        return json(400, {'error': 'Password is incorrect'});
      }
      isDeleted = true;
      return json(200, {});
    }
    if (isDeleted) return json(401, {'error': 'Please log in'});
    return json(200, {
      'folders': <Object>[],
      'files': <Object>[],
      'sessions': <Object>[],
      'user': {
        'id': 'a1b2',
        'name': 'Sam',
        'email': 'sam@example.com',
        'plan': 'free',
        'storage_used': 0,
        'storage_limit': 1,
        'has_password': true,
        'avatar_url': null,
      },
    });
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  testWidgets('deletes the account after the password', (tester) async {
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          clearThumbnailsProvider.overrideWithValue(() async {}),
        ],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(
      find.descendant(
        of: find.byType(NavigationBar),
        matching: find.text('Settings'),
      ),
    );
    await tester.pumpAndSettle();
    Future<void> reach(Finder finder) => tester.dragUntilVisible(
      finder,
      find.byType(ListView).last,
      const Offset(0, -100),
    );
    await reach(find.text('Delete account'));
    await tester.tap(find.text('Delete account'));
    await tester.pumpAndSettle();

    final delete = find.text('Delete my account');
    await tester.enterText(find.byType(TextFormField), 'wrong');
    await reach(delete);
    await tester.tap(delete);
    await tester.pumpAndSettle();
    expect(find.text('Password is incorrect'), findsOneWidget);

    await tester.enterText(find.byType(TextFormField), 'right');
    await tester.tap(delete);
    await tester.pumpAndSettle();
    expect(server.isDeleted, isTrue);
    expect(find.text('Log in'), findsWidgets);
  });
}

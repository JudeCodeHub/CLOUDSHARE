import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/shares/shares_screen.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class FakeShares implements HttpClientAdapter {
  // The links, as the server would list them
  final shares = <Map<String, Object?>>[];
  final sent = <String>[];

  static Map<String, Object?> link({Map<String, Object?> more = const {}}) => {
    'id': 's1',
    'token': 'abc',
    'permission': 'download',
    'resource_type': 'file',
    'resource_id': 'a1',
    'access_count': 12,
    'max_downloads': null,
    'expires_at': null,
    'has_password': false,
    'resource': {'name': 'notes.pdf', 'mime_type': 'application/pdf'},
    ...more,
  };

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    Object body = {'shares': shares};
    if (options.method != 'GET') {
      sent.add('${options.method} ${options.path} ${jsonEncode(options.data)}');
      final data = (options.data as Map).cast<String, Object?>();
      final saved = link(
        more: {
          'permission': data['permission'],
          'expires_at': data['expires_at'],
          'max_downloads': data['max_downloads'],
          if (data.containsKey('password'))
            'has_password': data['password'] != null,
        },
      );
      shares
        ..clear()
        ..add(saved);
      body = {'share': saved, 'is_existing': false};
    }
    return ResponseBody.fromString(
      jsonEncode(body),
      200,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

Future<void> openWith(
  WidgetTester tester,
  FakeShares server,
  Widget home,
) async {
  final api = createApiClient(CookieJar())..httpClientAdapter = server;
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        apiClientProvider.overrideWithValue(api),
        currentUserProvider.overrideWithBuild((ref, _) => null),
      ],
      child: MaterialApp(theme: lightTheme(), home: home),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  test('says how long a link lasts', () {
    final now = DateTime(2026, 6, 1, 12);
    expect(expiryText(null, now: now), 'never expires');
    expect(expiryText(DateTime(2026, 6, 1, 11), now: now), 'expired');
    expect(expiryText(DateTime(2026, 6, 1, 20), now: now), 'expires today');
    expect(expiryText(DateTime(2026, 6, 6, 12), now: now), 'expires in 5 days');
  });

  testWidgets('lists the shared links', (tester) async {
    final server = FakeShares()..shares.add(FakeShares.link());
    await openWith(tester, server, const SharesScreen());

    expect(find.text('notes.pdf'), findsOneWidget);
    expect(find.text('12 views · never expires'), findsOneWidget);
    expect(find.text('Can download'), findsOneWidget);
  });

  testWidgets('says when there are no links', (tester) async {
    await openWith(tester, FakeShares(), const SharesScreen());

    expect(find.text('No shared links'), findsOneWidget);
  });
}

import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/settings/devices_screen.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _FakeServer implements HttpClientAdapter {
  final ended = <String>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'DELETE') ended.add(options.path);
    Map<String, Object?> session(String id, String device) => {
      'id': id,
      'device': device,
      'is_mobile': id == '1',
      'is_current': id == '1',
      'created_at': '2026-12-12T09:05:00.000Z',
    };
    return ResponseBody.fromString(
      jsonEncode({
        'sessions': [
          session('1', 'CloudShare app on Android'),
          if (ended.isEmpty) session('2', 'Chrome on Linux'),
        ],
      }),
      200,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

Future<_FakeServer> _open(WidgetTester tester) async {
  final server = _FakeServer();
  final api = createApiClient(CookieJar())..httpClientAdapter = server;
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        apiClientProvider.overrideWithValue(api),
        currentUserProvider.overrideWithBuild((ref, _) => null),
      ],
      child: MaterialApp(theme: lightTheme(), home: const DevicesScreen()),
    ),
  );
  await tester.pumpAndSettle();
  return server;
}

void main() {
  testWidgets('logs out one other device', (tester) async {
    final server = await _open(tester);
    expect(find.text('This device'), findsOneWidget);

    await tester.tap(find.text('Log out'));
    await tester.pumpAndSettle();
    expect(server.ended, ['/auth/sessions/2']);
    expect(find.text('Chrome on Linux'), findsNothing);
    expect(find.text('Device logged out'), findsOneWidget);
  });

  testWidgets('asks before logging out all others', (tester) async {
    final server = await _open(tester);

    await tester.tap(find.text('Log out all other devices'));
    await tester.pumpAndSettle();
    expect(server.ended, isEmpty);
    await tester.tap(find.text('Log out').last);
    await tester.pumpAndSettle();
    expect(server.ended, ['/auth/sessions']);
    expect(find.text('Log out all other devices'), findsNothing);
  });
}

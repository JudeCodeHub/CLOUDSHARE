import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/search/search_screen.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _FakeServer implements HttpClientAdapter {
  final asked = <String>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    asked.add('${options.path}?${options.uri.query}');
    const date = '2026-12-01T10:00:00.000Z';
    return ResponseBody.fromString(
      jsonEncode({
        'folders': [
          {
            'id': 'f1',
            'name': 'Reports',
            'icon': 'Folder',
            'color': 'blue',
            'created_at': date,
            'item_count': 5,
          },
        ],
        'files': [
          {
            'id': 'a1',
            'name': 'report.pdf',
            'mime_type': 'application/pdf',
            'size': 10,
            'folder_id': 'f1',
            'created_at': date,
          },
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

void main() {
  testWidgets('searches after a pause and narrows the results', (tester) async {
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => null),
        ],
        child: MaterialApp(theme: lightTheme(), home: const SearchScreen()),
      ),
    );
    await tester.enterText(find.byType(TextField), 'rep');
    expect(server.asked, isEmpty);
    await tester.pump(const Duration(milliseconds: 300));
    await tester.pumpAndSettle();

    expect(server.asked, contains('/files?search=rep&limit=100'));
    expect(find.text('2 results'), findsOneWidget);
    expect(find.text('Folder · 5 items'), findsOneWidget);
    expect(find.text('10 B · Reports'), findsOneWidget);

    await tester.tap(find.text('Files'));
    await tester.pumpAndSettle();
    expect(find.text('1 result'), findsOneWidget);
    expect(find.text('Folder · 5 items'), findsNothing);
  });
}

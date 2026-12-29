import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/trash/trash_screen.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _FakeServer implements HttpClientAdapter {
  bool isEmpty = false;
  int files = 1;
  final asked = <String>[];
  final sent = <String>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    asked.add('${options.method} ${options.path}');
    if (options.method != 'GET') {
      final data = options.data == null ? '' : ' ${jsonEncode(options.data)}';
      sent.add('${options.method} ${options.path}$data');
    }
    if (options.path == '/auth/me') {
      return ResponseBody.fromString('', 401);
    }
    const date = '2026-01-02T10:00:00.000Z';
    return ResponseBody.fromString(
      jsonEncode({
        'folders': [
          if (!isEmpty)
            {
              'id': 'f1',
              'name': 'Old photos',
              'icon': 'Folder',
              'color': 'blue',
              'created_at': date,
              'trashed_at': date,
            },
        ],
        'files': [
          for (var i = 1; !isEmpty && i <= files; i++)
            {
              'id': 'a$i',
              'name': i == 1 ? 'draft.docx' : 'file $i',
              'mime_type': 'application/msword',
              'size': 10,
              'created_at': date,
              'trashed_at': date,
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

Future<void> _open(WidgetTester tester, _FakeServer server) async {
  final api = createApiClient(CookieJar())..httpClientAdapter = server;
  await tester.pumpWidget(
    ProviderScope(
      overrides: [
        apiClientProvider.overrideWithValue(api),
        currentUserProvider.overrideWithBuild((ref, _) => null),
      ],
      child: MaterialApp(theme: lightTheme(), home: const TrashScreen()),
    ),
  );
  await tester.pumpAndSettle();
}

void main() {
  testWidgets('builds only the rows on screen', (tester) async {
    await _open(tester, _FakeServer()..files = 200);

    expect(find.text('201 items'), findsOneWidget);
    expect(find.byType(ListTile).evaluate().length, lessThan(30));
  });

  testWidgets('lists what was deleted', (tester) async {
    await _open(tester, _FakeServer());

    expect(find.text('2 items'), findsOneWidget);
    expect(find.text('Old photos'), findsOneWidget);
    expect(find.text('10 B · Deleted 2 Jan'), findsOneWidget);
  });

  testWidgets('restores from the icon and from the menu', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);

    await tester.tap(find.byTooltip('Restore draft.docx'));
    await tester.pumpAndSettle();
    expect(find.text('Restored'), findsOneWidget);

    await tester.tap(find.text('Old photos'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Restore'));
    await tester.pumpAndSettle();
    expect(server.sent, [
      'POST /items/restore {"folder_ids":[],"file_ids":["a1"]}',
      'POST /items/restore {"folder_ids":["f1"],"file_ids":[]}',
    ]);
  });

  testWidgets('asks before deleting forever or emptying', (tester) async {
    final server = _FakeServer();
    await _open(tester, server);

    await tester.tap(find.text('draft.docx'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete forever'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Cancel'));
    await tester.pumpAndSettle();
    expect(server.sent, isEmpty);

    await tester.tap(find.text('draft.docx'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete forever'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Delete'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Empty'));
    await tester.pumpAndSettle();
    expect(
      find.text("2 items will be deleted forever. You can't undo this."),
      findsOneWidget,
    );
    await tester.tap(find.text('Delete'));
    await tester.pumpAndSettle();
    expect(server.sent, [
      'POST /items/delete {"folder_ids":[],"file_ids":["a1"]}',
      'DELETE /trash/empty',
    ]);
  });

  testWidgets('says when Trash is empty', (tester) async {
    await _open(tester, _FakeServer()..isEmpty = true);

    expect(find.text('Trash is empty'), findsOneWidget);
  });
}

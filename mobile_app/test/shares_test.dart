import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/shares/send_link.dart';
import 'package:cloudshare/features/shares/share_sheet.dart';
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
    'download_count': 3,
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
    if (options.method == 'DELETE') {
      sent.add('${options.method} ${options.path}');
      shares.clear();
      body = {'message': 'Share link revoked'};
    } else if (options.method != 'GET') {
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

  test('counts downloads against the limit', () {
    expect(downloadsText(1, null), '1 download');
    expect(downloadsText(3, 10), '3 of 10 downloads');
  });

  testWidgets('lists the shared links', (tester) async {
    final server = FakeShares()..shares.add(FakeShares.link());
    await openWith(tester, server, const SharesScreen());

    expect(find.text('notes.pdf'), findsOneWidget);
    expect(find.text('12 views · 3 downloads · never expires'), findsOneWidget);
    expect(find.text('Can download'), findsOneWidget);
  });

  testWidgets('creates a link for an item that has none', (tester) async {
    final server = FakeShares();
    await openWith(tester, server, const _ShareButton());
    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('Create link'));
    await tester.pumpAndSettle();
    expect(find.text('http://localhost:5173/s/abc'), findsOneWidget);
    expect(find.text('Create link'), findsNothing);
    expect(server.sent.single, contains('"permission":"download"'));
  });

  testWidgets('sets permission, password and limit', (tester) async {
    final server = FakeShares();
    await openWith(tester, server, const _ShareButton());
    await tester.tap(find.text('Open'));
    await tester.pumpAndSettle();

    Future<void> tap(String text) async {
      await tester.ensureVisible(find.text(text));
      await tester.pumpAndSettle();
      await tester.tap(find.text(text));
      await tester.pumpAndSettle();
    }

    // Viewers can't download, so there is no limit to set
    await tap('View only');
    expect(find.text('Download limit'), findsNothing);
    await tap('Download');
    await tap('Download limit');
    await tap('Password');
    await tap('Create link');
    expect(find.text('At least 4 characters'), findsWidgets);
    expect(server.sent, isEmpty);

    await tester.enterText(find.byType(TextFormField).first, 'secret');
    await tap('Create link');
    expect(server.sent.single, contains('"max_downloads":10'));
    expect(server.sent.single, contains('"password":"secret"'));
  });

  testWidgets('edits a link, keeping its password', (tester) async {
    final server = FakeShares()
      ..shares.add(FakeShares.link(more: {'has_password': true}));
    await openWith(tester, server, const SharesScreen());
    await tester.tap(find.byTooltip('More for notes.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Edit link'));
    await tester.pumpAndSettle();

    await tester.tap(find.text('View only').last);
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Save changes'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Save changes'));
    await tester.pumpAndSettle();
    expect(server.sent.single, startsWith('PATCH /shares/s1 '));
    expect(server.sent.single, isNot(contains('"password"')));
    expect(find.text('Link updated'), findsOneWidget);
    expect(find.text('View only'), findsOneWidget);
  });

  testWidgets('asks before deleting a link', (tester) async {
    final server = FakeShares()..shares.add(FakeShares.link());
    await openWith(tester, server, const SharesScreen());

    Future<void> choose(String button) async {
      await tester.tap(find.byTooltip('More for notes.pdf'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Delete link'));
      await tester.pumpAndSettle();
      await tester.tap(find.text(button));
      await tester.pumpAndSettle();
    }

    await choose('Cancel');
    expect(server.sent, isEmpty);

    await choose('Delete');
    expect(server.sent, ['DELETE /shares/s1']);
    expect(find.text('Link deleted'), findsOneWidget);
    expect(find.text('No shared links'), findsOneWidget);
  });

  testWidgets('copies and sends a link', (tester) async {
    final copied = <Object?>[];
    final sent = <String>[];
    tester.binding.defaultBinaryMessenger.setMockMethodCallHandler(
      SystemChannels.platform,
      (call) async {
        if (call.method == 'Clipboard.setData') {
          copied.add((call.arguments as Map)['text']);
        }
        return null;
      },
    );
    final server = FakeShares()..shares.add(FakeShares.link());
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => null),
          sendTextProvider.overrideWithValue((text) async => sent.add(text)),
        ],
        child: MaterialApp(theme: lightTheme(), home: const SharesScreen()),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.text('Copy link'));
    await tester.pumpAndSettle();
    expect(find.text('Link copied'), findsOneWidget);

    await tester.tap(find.byTooltip('More for notes.pdf'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Edit link'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Send'));
    await tester.pumpAndSettle();
    expect(copied, ['http://localhost:5173/s/abc']);
    expect(sent, ['http://localhost:5173/s/abc']);
  });

  testWidgets('says when there are no links', (tester) async {
    await openWith(tester, FakeShares(), const SharesScreen());

    expect(find.text('No shared links'), findsOneWidget);
  });
}

// Opens the share sheet for notes.pdf
class _ShareButton extends StatelessWidget {
  const _ShareButton();

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: TextButton(
        onPressed: () =>
            showShareSheet(context, resourceId: 'a1', name: 'notes.pdf'),
        child: const Text('Open'),
      ),
    );
  }
}

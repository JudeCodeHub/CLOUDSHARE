import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/settings/storage_screen.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class _FakeServer implements HttpClientAdapter {
  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    Map<String, Object?> kind(String name, int size, int count) => {
      'kind': name,
      'size': size,
      'file_count': count,
    };
    return ResponseBody.fromString(
      jsonEncode(
        options.path == '/auth/usage'
            ? {
                'ai_requests_today': 3,
                'open_file_requests': 1,
                'limits': {
                  'ai_requests': 10,
                  'file_requests': null,
                  'file_size_mb': 100,
                },
              }
            : options.path == '/auth/storage'
            ? {
                'kinds': [
                  kind('images', 3 * 1024, 2),
                  kind('videos', 0, 0),
                  kind('documents', 1024, 1),
                  kind('other', 0, 0),
                ],
                'trashed_size': 1024,
              }
            : {
                'user': {
                  'id': 'a1b2',
                  'name': 'Sam Perera',
                  'email': 'sam@example.com',
                  'plan': 'free',
                  'storage_used': 4096,
                  'storage_limit': 1024 * 1024,
                  'has_password': true,
                },
              },
      ),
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
  testWidgets('shows the storage used by each kind', (tester) async {
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild(
            (ref, _) => const User(
              id: 'a1b2',
              name: 'Sam Perera',
              email: 'sam@example.com',
              plan: 'free',
              storageUsed: 0,
              storageLimit: 1024 * 1024,
              hasPassword: true,
            ),
          ),
        ],
        child: MaterialApp(theme: lightTheme(), home: const StorageScreen()),
      ),
    );
    await tester.pumpAndSettle();

    // The total is asked for again
    expect(find.textContaining('4 KB of 1 MB'), findsOneWidget);
    expect(find.text('Photos'), findsOneWidget);
    expect(find.text('2 files · 3 KB'), findsOneWidget);
    expect(find.text('1 file · 1 KB'), findsOneWidget);
    expect(find.text('1 KB of this is in the trash.'), findsOneWidget);

    await tester.dragUntilVisible(
      find.textContaining('Largest file'),
      find.byType(ListView),
      const Offset(0, -100),
    );
    expect(find.text('Free plan'), findsOneWidget);
    expect(find.text('3 of 10'), findsOneWidget);
    expect(find.text('1 of unlimited'), findsOneWidget);
    expect(find.text('Largest file you can upload: 100 MB'), findsOneWidget);
  });
}

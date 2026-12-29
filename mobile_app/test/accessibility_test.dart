import 'dart:convert';

import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/app/router.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

// Has something on every screen, with long names
class _Server implements HttpClientAdapter {
  _Server(this.loggedIn);
  final bool loggedIn;
  @override
  Future<ResponseBody> fetch(
    RequestOptions o,
    Stream<Uint8List>? s,
    Future<void>? c,
  ) async {
    final date = '2026-12-01T10:00:00.000Z';
    final folder = {
      'id': 'f1',
      'name': 'University lecture material',
      'icon': 'Folder',
      'color': 'blue',
      'created_at': date,
    };
    final file = {
      'id': 'a1',
      'name': 'Semester notes for the final exam.pdf',
      'mime_type': 'application/pdf',
      'size': 1234567,
      'created_at': date,
      'trashed_at': date,
    };
    final body = switch (o.path) {
      '/shares' => {
        'shares': [
          {
            'id': 's1',
            'token': 't',
            'permission': 'download',
            'resource_type': 'file',
            'resource_id': 'a1',
            'resource': {'name': file['name'], 'mime_type': 'application/pdf'},
            'expires_at': date,
            'max_downloads': 10,
            'has_password': true,
            'access_count': 3,
            'download_count': 1,
          },
        ],
      },
      '/auth/sessions' => {
        'sessions': [
          {
            'id': '1',
            'device': 'CloudShare app on Android',
            'is_mobile': true,
            'is_current': true,
            'created_at': date,
          },
          {
            'id': '2',
            'device': 'Chrome on Linux',
            'is_mobile': false,
            'is_current': false,
            'created_at': date,
          },
        ],
      },
      '/auth/storage' => {
        'kinds': [
          for (final k in ['images', 'videos', 'documents', 'other'])
            {'kind': k, 'size': 100000000, 'file_count': 12},
        ],
        'trashed_size': 5000,
      },
      '/auth/usage' => {
        'ai_requests_today': 3,
        'open_file_requests': 1,
        'limits': {'ai_requests': 10, 'file_requests': 2, 'file_size_mb': 100},
      },
      _ => {
        'folders': [folder],
        'files': [file],
        'user': {
          'id': 'u',
          'name': 'Maya Fernando',
          'email': 'maya.fernando@example.com',
          'plan': 'free',
          'storage_used': 335544320,
          'storage_limit': 1073741824,
          'has_password': true,
          'avatar_url': null,
        },
      },
    };
    final status = !loggedIn && o.path == '/auth/me' ? 401 : 200;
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

const _in = [
  Routes.drive,
  Routes.search,
  Routes.shared,
  Routes.trash,
  Routes.settings,
  Routes.profile,
  Routes.devices,
  Routes.storage,
  Routes.deleteAccount,
  Routes.uploads,
];
const _out = [
  Routes.welcome,
  Routes.login,
  Routes.register,
  Routes.forgotPassword,
];

void main() {
  for (final (scale, mode) in [
    (1.0, Brightness.dark),
    (2.0, Brightness.light),
  ]) {
    for (final route in [..._in, ..._out]) {
      testWidgets('$route fits, text x$scale, ${mode.name}', (tester) async {
        // A small phone
        tester.view.physicalSize = const Size(360, 780);
        tester.view.devicePixelRatio = 1;
        tester.platformDispatcher.platformBrightnessTestValue = mode;
        tester.platformDispatcher.textScaleFactorTestValue = scale;
        addTearDown(tester.view.reset);
        addTearDown(tester.platformDispatcher.clearAllTestValues);
        final semantics = tester.ensureSemantics();
        final api = createApiClient(CookieJar())
          ..httpClientAdapter = _Server(_in.contains(route));
        await tester.pumpWidget(
          ProviderScope(
            overrides: [apiClientProvider.overrideWithValue(api)],
            child: const CloudShareApp(),
          ),
        );
        await tester.pumpAndSettle();
        ProviderScope.containerOf(tester.element(find.byType(CloudShareApp)))
            .read(routerProvider)
            .go(route);
        // Overflowing text fails the test by itself
        await tester.pumpAndSettle();

        await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
        await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
        semantics.dispose();
      });
    }
  }
}

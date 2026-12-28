import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/core/cookie_store.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

// Accepts one password, and knows who is logged in afterwards
class _FakeServer implements HttpClientAdapter {
  bool isLoggedIn = false;
  bool isAway = false;

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (isAway) throw const SocketException('No connection');
    if (options.path == '/auth/logout') {
      isLoggedIn = false;
      return _json(200, {});
    }
    if (options.path == '/auth/login') {
      isLoggedIn = (options.data as Map)['password'] == 'right';
      if (!isLoggedIn) {
        return _json(401, {'error': 'Incorrect email or password'});
      }
    }
    if (options.path == '/auth/forgot-password') return _json(200, {});
    if (options.path == '/auth/register') isLoggedIn = true;
    if (!isLoggedIn) return _json(401, {'error': 'Please log in'});
    return _json(200, {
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

  ResponseBody _json(int status, Object body) {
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

void main() {
  testWidgets('checks the fields, then logs in', (tester) async {
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(api)],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Log in'));
    await tester.pumpAndSettle();

    Future<void> submit() async {
      await tester.tap(find.widgetWithText(FilledButton, 'Log in'));
      await tester.pumpAndSettle();
    }

    await submit();
    expect(find.text('Email is required'), findsOneWidget);
    expect(find.text('Password is required'), findsOneWidget);

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.first, 'sam@example.com');
    await tester.enterText(fields.last, 'wrong');
    await submit();
    expect(find.text('Incorrect email or password'), findsOneWidget);

    await tester.enterText(fields.last, 'right');
    await submit();
    expect(find.text('My Drive'), findsOneWidget);
  });

  testWidgets('checks the fields, then signs up', (tester) async {
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(api)],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Get started'));
    await tester.pumpAndSettle();

    Future<void> submit() async {
      final button = find.widgetWithText(FilledButton, 'Create account');
      await tester.ensureVisible(button);
      await tester.tap(button);
      await tester.pumpAndSettle();
    }

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(2), 'short');
    await submit();
    expect(find.text('Name is required'), findsOneWidget);
    expect(find.text('Password must be at least 8 characters'), findsOneWidget);

    await tester.enterText(fields.at(0), 'Sam');
    await tester.enterText(fields.at(1), 'sam@example.com');
    await tester.enterText(fields.at(2), 'long enough');
    await submit();
    expect(find.text('My Drive'), findsOneWidget);
  });

  testWidgets('asks for a reset link', (tester) async {
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(api)],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('Log in'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Forgot password?'));
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField), 'sam@example.com');
    await tester.tap(find.text('Send link'));
    await tester.pumpAndSettle();

    expect(find.textContaining('Check your email.'), findsOneWidget);
  });

  Future<ProviderContainer> openLoggedIn(
    WidgetTester tester,
    _FakeServer server,
  ) async {
    server.isLoggedIn = true;
    final container = ProviderContainer(
      overrides: [cookieJarProvider.overrideWithValue(CookieJar())],
    );
    addTearDown(container.dispose);
    container.read(apiClientProvider).httpClientAdapter = server;
    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();
    return container;
  }

  for (final isAway in [false, true]) {
    testWidgets('logs out, server away: $isAway', (tester) async {
      final server = _FakeServer();
      await openLoggedIn(tester, server);
      await tester.tap(find.text('Settings'));
      await tester.pumpAndSettle();

      server.isAway = isAway;
      await tester.tap(find.text('Log out'));
      await tester.pumpAndSettle();

      // Not Welcome, because this phone has logged in before
      expect(find.text('Welcome back'), findsOneWidget);
    });
  }

  testWidgets('returns to Welcome when the session ends', (tester) async {
    final server = _FakeServer();
    final container = await openLoggedIn(tester, server);
    expect(find.text('My Drive'), findsOneWidget);

    server.isLoggedIn = false;
    final request = container.read(apiClientProvider).get<void>('/files');
    final failure = expectLater(request, throwsA(isA<DioException>()));
    await tester.pumpAndSettle();
    await failure;

    expect(find.text('Welcome back'), findsOneWidget);
  });
}

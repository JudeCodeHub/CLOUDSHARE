import 'dart:convert';

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/register_screen.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

// Refuses every sign up, as for an email already in use
class _FakeServer implements HttpClientAdapter {
  final sent = <Object?>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.path == '/auth/register') sent.add(options.data);
    return ResponseBody.fromString(
      jsonEncode({'error': 'This email is already used'}),
      options.path == '/auth/register' ? 409 : 200,
      headers: {
        Headers.contentTypeHeader: [Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

void main() {
  testWidgets('checks the fields and shows what the server says', (
    tester,
  ) async {
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiClientProvider.overrideWithValue(api)],
        child: MaterialApp(theme: lightTheme(), home: const RegisterScreen()),
      ),
    );
    await tester.pumpAndSettle();
    final button = find.text('Create account').last;

    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pump();
    expect(find.text('Name is required'), findsOneWidget);
    expect(find.text('Email is required'), findsOneWidget);
    expect(server.sent, isEmpty);

    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(0), 'Sam');
    await tester.enterText(fields.at(1), 'sam@example.com');
    await tester.enterText(fields.at(2), 'long-enough');
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pumpAndSettle();
    expect(server.sent, hasLength(1));
    expect(find.text('This email is already used'), findsOneWidget);
  });
}

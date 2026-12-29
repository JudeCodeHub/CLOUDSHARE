import 'dart:convert';
import 'dart:io';

import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/core/api_client.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/drive/drive_contents.dart';
import 'package:cloudshare/features/settings/avatar.dart';
import 'package:cloudshare/features/settings/profile_screen.dart';
import 'package:cloudshare/features/settings/theme_choice.dart';
import 'package:cookie_jar/cookie_jar.dart';
import 'package:dio/dio.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const _user = User(
  id: 'a1b2',
  name: 'Sam Perera',
  email: 'sam@example.com',
  plan: 'free',
  storageUsed: 1024,
  storageLimit: 1024 * 1024,
  hasPassword: true,
);

class _FakeServer implements HttpClientAdapter {
  final saved = <Object?>[];
  final passwords = <Object?>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    if (options.method == 'PATCH') saved.add(options.data);
    if (options.method == 'POST') passwords.add(options.data);
    return ResponseBody.fromString(
      jsonEncode({
        'user': {
          'id': _user.id,
          'name': saved.isEmpty ? _user.name : (saved.last as Map)['name'],
          'email': _user.email,
          'plan': _user.plan,
          'storage_used': _user.storageUsed,
          'storage_limit': _user.storageLimit,
          'has_password': true,
          'avatar_url': null,
        },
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
  testWidgets('shows the account and changes the theme', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          currentUserProvider.overrideWithBuild((ref, _) => _user),
          driveProvider.overrideWithBuild(
            (ref, _) => const DriveContents(folders: [], files: []),
          ),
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

    expect(find.text('Sam Perera'), findsOneWidget);
    expect(find.text('FREE'), findsOneWidget);
    expect(find.text('1 KB of 1 MB'), findsOneWidget);

    Brightness shown() =>
        Theme.of(tester.element(find.text('Appearance'))).brightness;
    expect(shown(), Brightness.light);
    await tester.tap(find.text('Dark'));
    await tester.pumpAndSettle();
    expect(shown(), Brightness.dark);
  });

  testWidgets('saves a new name', (tester) async {
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => _user),
        ],
        child: MaterialApp(theme: lightTheme(), home: const ProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();

    await tester.enterText(find.byType(TextFormField).first, ' ');
    await tester.tap(find.text('Save name'));
    await tester.pump();
    expect(find.text('Name is required'), findsOneWidget);
    expect(server.saved, isEmpty);

    await tester.enterText(find.byType(TextFormField).first, 'Sam Silva');
    await tester.tap(find.text('Save name'));
    await tester.pumpAndSettle();
    expect(server.saved, [
      {'name': 'Sam Silva'},
    ]);
    expect(find.text('Name saved'), findsOneWidget);
    expect(find.text('SS'), findsOneWidget);
  });

  testWidgets('changes the picture, from the gallery', (tester) async {
    final uploaded = <String>[];
    final api = createApiClient(CookieJar())..httpClientAdapter = _FakeServer();
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => _user),
          pickAvatarProvider.overrideWithValue((source) async => '/me.jpg'),
          uploadAvatarProvider.overrideWithValue(
            (path) async => uploaded.add(path),
          ),
        ],
        child: MaterialApp(theme: lightTheme(), home: const ProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();

    await tester.tap(find.byTooltip('Change picture'));
    await tester.pumpAndSettle();
    // There is no picture to remove yet
    expect(find.text('Remove picture'), findsNothing);
    await tester.tap(find.text('Choose a photo'));
    await tester.pumpAndSettle();
    expect(uploaded, ['/me.jpg']);
    expect(find.text('Picture saved'), findsOneWidget);
  });

  testWidgets('changes the password', (tester) async {
    final server = _FakeServer();
    final api = createApiClient(CookieJar())..httpClientAdapter = server;
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          apiClientProvider.overrideWithValue(api),
          currentUserProvider.overrideWithBuild((ref, _) => _user),
        ],
        child: MaterialApp(theme: lightTheme(), home: const ProfileScreen()),
      ),
    );
    await tester.pumpAndSettle();

    final button = find.text('Change password');
    await tester.dragUntilVisible(
      button,
      find.byType(ListView),
      const Offset(0, -100),
    );
    // The name, then the current and the new password
    final fields = find.byType(TextFormField);
    await tester.enterText(fields.at(1), 'old-secret');
    await tester.enterText(fields.at(2), 'short');
    await tester.tap(button);
    await tester.pumpAndSettle();
    expect(server.passwords, isEmpty);
    expect(find.text('Password must be at least 8 characters'), findsOneWidget);

    await tester.enterText(fields.at(2), 'new-secret');
    await tester.ensureVisible(button);
    await tester.tap(button);
    await tester.pumpAndSettle();
    expect(server.passwords, [
      {'current_password': 'old-secret', 'new_password': 'new-secret'},
    ]);
    expect(find.textContaining('Password changed'), findsOneWidget);
  });

  test('remembers the chosen theme', () async {
    final folder = await Directory.systemTemp.createTemp('theme');
    addTearDown(() => folder.delete(recursive: true));
    ProviderContainer startApp() => ProviderContainer.test(
      overrides: [
        themeChoiceProvider.overrideWith(
          () => ThemeChoice(File('${folder.path}/theme')),
        ),
      ],
    );

    expect(startApp().read(themeChoiceProvider), ThemeMode.system);
    startApp().read(themeChoiceProvider.notifier).choose(ThemeMode.dark);
    expect(startApp().read(themeChoiceProvider), ThemeMode.dark);
  });
}

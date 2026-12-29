import 'dart:io';

import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/drive/drive_contents.dart';
import 'package:cloudshare/features/settings/theme_choice.dart';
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

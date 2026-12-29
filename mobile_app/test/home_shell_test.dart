import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/drive/drive_contents.dart';
import 'package:cloudshare/features/drive/drive_folder.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const _user = User(
  id: 'a1b2',
  name: 'Sam',
  email: 'sam@example.com',
  plan: 'free',
  storageUsed: 0,
  storageLimit: 1,
  hasPassword: true,
);

final _drive = DriveContents(
  folders: [
    DriveFolder(
      id: 'f1',
      name: 'University',
      icon: 'Folder',
      color: 'blue',
      createdAt: DateTime(2026),
    ),
  ],
  files: const [],
);

void main() {
  testWidgets('each tab remembers its place', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          currentUserProvider.overrideWithBuild((ref, _) => _user),
          driveProvider.overrideWith((ref, _) => _drive),
        ],
        child: const CloudShareApp(),
      ),
    );
    await tester.pumpAndSettle();

    Future<void> tap(Finder finder) async {
      await tester.tap(finder);
      await tester.pumpAndSettle();
    }

    final bar = find.byType(NavigationBar);
    Finder tab(String name) =>
        find.descendant(of: bar, matching: find.text(name));

    await tap(find.text('University'));
    expect(find.byType(FloatingActionButton), findsOneWidget);

    await tap(tab('Trash'));
    expect(find.widgetWithText(AppBar, 'University'), findsNothing);
    expect(find.byType(FloatingActionButton), findsNothing);

    await tap(tab('Drive'));
    expect(find.widgetWithText(AppBar, 'University'), findsOneWidget);

    await tap(tab('Drive'));
    expect(find.text('My Drive'), findsOneWidget);
    expect(find.widgetWithText(AppBar, 'University'), findsNothing);
  });
}

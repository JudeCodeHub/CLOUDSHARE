import 'package:cloudshare/app/app.dart';
import 'package:cloudshare/features/auth/current_user.dart';
import 'package:cloudshare/features/auth/user.dart';
import 'package:cloudshare/features/drive/drive_contents.dart';
import 'package:cloudshare/features/drive/drive_folder.dart';
import 'package:cloudshare/features/drive/folder_path.dart';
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

// An app bar with this title; the path below it can repeat the name
Finder titled(String title) => find.byWidgetPredicate(
  (widget) =>
      widget is AppBar &&
      widget.title is Text &&
      (widget.title! as Text).data == title,
);

void main() {
  testWidgets('each tab remembers its place', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          currentUserProvider.overrideWithBuild((ref, _) => _user),
          driveProvider.overrideWithBuild((ref, _) => _drive),
          folderPathProvider.overrideWith(
            (ref, _) => (name: 'University', parents: <PathPart>[]),
          ),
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
    expect(titled('University'), findsNothing);
    expect(find.byType(FloatingActionButton), findsNothing);

    await tap(tab('Drive'));
    expect(titled('University'), findsOneWidget);

    await tap(tab('Drive'));
    expect(find.text('Search your files'), findsOneWidget);
    expect(titled('University'), findsNothing);

    // The phone's back button: up one folder, or from another tab to Drive
    Future<void> back() async {
      await tester.binding.handlePopRoute();
      await tester.pumpAndSettle();
    }

    await tap(find.text('University'));
    await tap(tab('Settings'));
    await back();
    expect(titled('University'), findsOneWidget);

    await back();
    expect(find.text('Search your files'), findsOneWidget);
  });
}

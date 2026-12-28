import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/drive_folder.dart';
import 'package:cloudshare/features/drive/folder_card.dart';
import 'package:cloudshare/features/drive/folder_look.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lucide_icons_flutter/lucide_icons.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test("uses the website's icon names, with a folder as the fallback", () {
    expect(folderIcon('Briefcase'), LucideIcons.briefcase);
    expect(folderIcon('GraduationCap'), LucideIcons.graduationCap);
    expect(folderIcon('NoSuchIcon'), LucideIcons.folder);
  });

  for (final textScale in [1.0, 2.0]) {
    testWidgets('fits its grid cell at text size $textScale', (tester) async {
      tester.platformDispatcher.textScaleFactorTestValue = textScale;
      addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);

      await tester.pumpWidget(
        MaterialApp(
          theme: lightTheme(),
          home: Scaffold(
            body: Builder(
              builder: (context) => SizedBox(
                width: 160,
                height: FolderCard.heightFor(context),
                child: FolderCard(
                  folder: DriveFolder(
                    id: 'f1',
                    name: 'A folder with a very long name',
                    icon: 'Briefcase',
                    color: 'amber',
                    createdAt: DateTime(2026),
                    itemCount: 1,
                  ),
                ),
              ),
            ),
          ),
        ),
      );

      expect(tester.takeException(), isNull);
      expect(find.text('1 item'), findsOneWidget);
    });
  }
}

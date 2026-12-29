import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/drive_file.dart';
import 'package:cloudshare/features/drive/folder_path.dart';
import 'package:cloudshare/features/drive/item_details.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  testWidgets('shows what is known about a file', (tester) async {
    final file = DriveFile(
      id: 'a1',
      name: 'notes.pdf',
      mimeType: 'application/pdf',
      size: 2048,
      createdAt: DateTime(2026, 12, 12, 9, 5),
      folderId: 'f1',
    );
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          folderPathProvider.overrideWith(
            (ref, _) => (
              name: 'University',
              parents: <PathPart>[(id: 'f0', name: 'Study')],
            ),
          ),
        ],
        child: MaterialApp(
          theme: lightTheme(),
          home: Scaffold(
            body: Builder(
              builder: (context) => TextButton(
                onPressed: () => showFileDetails(context, file),
                child: const Text('open'),
              ),
            ),
          ),
        ),
      ),
    );
    await tester.tap(find.text('open'));
    await tester.pumpAndSettle();

    for (final value in [
      'notes.pdf',
      'PDF file',
      '2 KB',
      'My Drive > Study > University',
      '12 Dec 2026, 09:05',
    ]) {
      expect(find.text(value), findsOneWidget);
    }
  });
}

import 'package:cloudshare/app/theme.dart';
import 'package:cloudshare/features/drive/drive_file.dart';
import 'package:cloudshare/features/drive/file_kind.dart';
import 'package:cloudshare/features/drive/file_row.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

void main() {
  test('picks the kind from the file type', () {
    const office = 'application/vnd.openxmlformats-officedocument.';
    expect(FileKind.of('image/png'), FileKind.image);
    expect(FileKind.of('application/pdf'), FileKind.pdf);
    expect(FileKind.of('application/zip'), FileKind.archive);
    expect(
      FileKind.of('${office}wordprocessingml.document'),
      FileKind.document,
    );
    expect(FileKind.of('${office}spreadsheetml.sheet'), FileKind.sheet);
    expect(FileKind.of('application/json'), FileKind.code);
    expect(FileKind.of('application/octet-stream'), FileKind.other);
  });

  testWidgets('a long name stays on one line', (tester) async {
    await tester.pumpWidget(
      MaterialApp(
        theme: lightTheme(),
        home: Scaffold(
          body: FileRow(
            file: DriveFile(
              id: 'a1',
              name: '${'very long name ' * 10}.pdf',
              mimeType: 'application/pdf',
              size: 880640,
              createdAt: DateTime.now(),
            ),
          ),
        ),
      ),
    );

    expect(tester.takeException(), isNull);
    expect(find.text('860 KB · Today'), findsOneWidget);
  });
}
